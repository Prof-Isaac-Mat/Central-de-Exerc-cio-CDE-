import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, TEACHER_ADMIN_EMAIL } from '../firebase';
import type { AffectiveRating, ErrorCategory, FadingLevel, PolyModuleId, SessionRecord } from '../types';

export const ALL_MODULE_IDS: PolyModuleId[] = ['like-terms', 'add-sub', 'multiply', 'division'];

export interface ClassroomSettings {
  collectionMode: boolean;
  unlockedModules: PolyModuleId[];
  updatedAt?: Date | null;
}

export interface ParticipantProfile {
  code: string;
  grantedModules: PolyModuleId[];
  level1CompletedModules: PolyModuleId[];
  level3UnlockedModules: PolyModuleId[];
  completedExerciseIds: string[];
  createdAt?: Date | null;
  lastSeenAt?: Date | null;
}

const DEFAULT_SETTINGS: ClassroomSettings = {
  collectionMode: false,
  unlockedModules: ALL_MODULE_IDS,
};

function sanitizeModuleList(input: unknown): PolyModuleId[] {
  if (!Array.isArray(input)) return [];
  const valid = new Set<PolyModuleId>(ALL_MODULE_IDS);
  const out: PolyModuleId[] = [];
  for (const item of input) {
    if (typeof item === 'string' && valid.has(item as PolyModuleId) && !out.includes(item as PolyModuleId)) {
      out.push(item as PolyModuleId);
    }
    if (out.length >= 4) break;
  }
  return out;
}

function sanitizeStringList(input: unknown, maxItems: number): string[] {
  if (!Array.isArray(input)) return [];
  const out: string[] = [];
  for (const item of input) {
    if (typeof item === 'string' && item.trim().length > 0 && !out.includes(item)) {
      out.push(item.slice(0, 120));
    }
    if (out.length >= maxItems) break;
  }
  return out;
}

function clip(value: string | undefined, maxLen: number): string {
  return (value ?? '').slice(0, maxLen);
}

function timestampToDate(ts: unknown): Date | null {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate();
  }
  return null;
}

/** Normalizes anonymous participant codes to strictly match Firestore rules regex. */
export function normalizeParticipantCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 24);
}

export function isValidParticipantCode(code: string): boolean {
  return /^[A-Za-z0-9_-]{2,24}$/.test(code);
}

export function isAuthorizedTeacher(): boolean {
  const user = auth.currentUser;
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === TEACHER_ADMIN_EMAIL.toLowerCase()
  );
}

/** Live listener on global classroom settings (non-PII). */
export function subscribeClassroomSettings(
  onUpdate: (settings: ClassroomSettings) => void,
  onStatus?: (connected: boolean) => void
): Unsubscribe {
  const settingsRef = doc(db, 'settings', 'classroom');
  return onSnapshot(
    settingsRef,
    (snap) => {
      onStatus?.(true);
      if (!snap.exists()) {
        onUpdate(DEFAULT_SETTINGS);
        return;
      }
      const data = snap.data();
      onUpdate({
        collectionMode: Boolean(data.collectionMode),
        unlockedModules: sanitizeModuleList(data.unlockedModules),
        updatedAt: timestampToDate(data.updatedAt),
      });
    },
    (error) => {
      onStatus?.(false);
      console.warn('Classroom settings listener unavailable (using local state):', error.message);
    }
  );
}

/** Teacher-only write for classroom settings (Mode Coleta + globally unlocked modules). */
export async function saveClassroomSettings(
  collectionMode: boolean,
  unlockedModules: PolyModuleId[]
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Entre com sua conta Google autorizada para atualizar a turma.');
  }
  const path = 'settings/classroom';
  const payload = {
    collectionMode: Boolean(collectionMode),
    unlockedModules: sanitizeModuleList(unlockedModules),
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  try {
    await setDoc(doc(db, 'settings', 'classroom'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

/** Registers participant code on first connect or updates its lastSeenAt/progress without touching grantedModules. */
export async function syncParticipantToCloud(
  rawCode: string,
  progress?: {
    level1CompletedModules?: PolyModuleId[];
    level3UnlockedModules?: PolyModuleId[];
    completedExerciseIds?: string[];
  }
): Promise<void> {
  const code = normalizeParticipantCode(rawCode);
  if (!isValidParticipantCode(code)) return;

  const ref = doc(db, 'participants', code);
  try {
    const snap = await getDoc(ref);
    const l1 = sanitizeModuleList(progress?.level1CompletedModules ?? []);
    const l3 = sanitizeModuleList(progress?.level3UnlockedModules ?? []);
    const done = sanitizeStringList(progress?.completedExerciseIds ?? [], 32);

    if (!snap.exists()) {
      await setDoc(ref, {
        code,
        grantedModules: [],
        level1CompletedModules: l1,
        level3UnlockedModules: l3,
        completedExerciseIds: done,
        createdAt: serverTimestamp(),
        lastSeenAt: serverTimestamp(),
      });
    } else {
      const existing = snap.data();
      const mergedL1 = sanitizeModuleList([
        ...sanitizeModuleList(existing.level1CompletedModules),
        ...l1,
      ]);
      const mergedL3 = sanitizeModuleList([
        ...sanitizeModuleList(existing.level3UnlockedModules),
        ...l3,
      ]);
      const mergedDone = sanitizeStringList(
        [...sanitizeStringList(existing.completedExerciseIds, 32), ...done],
        32
      );
      await updateDoc(ref, {
        level1CompletedModules: mergedL1,
        level3UnlockedModules: mergedL3,
        completedExerciseIds: mergedDone,
        lastSeenAt: serverTimestamp(),
      });
    }
  } catch (error) {
    // Do not crash offline student sessions; log cleanly for diagnostics.
    console.warn('Participant sync skipped (offline or denied):', error instanceof Error ? error.message : error);
  }
}

/** Live listener on the student's own participant doc (to pick up teacher module unlocks in real time). */
export function subscribeMyParticipant(
  rawCode: string,
  onUpdate: (profile: ParticipantProfile | null) => void
): Unsubscribe {
  const code = normalizeParticipantCode(rawCode);
  if (!isValidParticipantCode(code)) {
    onUpdate(null);
    return () => {};
  }
  const ref = doc(db, 'participants', code);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onUpdate(null);
        return;
      }
      const d = snap.data();
      onUpdate({
        code: typeof d.code === 'string' ? d.code : code,
        grantedModules: sanitizeModuleList(d.grantedModules),
        level1CompletedModules: sanitizeModuleList(d.level1CompletedModules),
        level3UnlockedModules: sanitizeModuleList(d.level3UnlockedModules),
        completedExerciseIds: sanitizeStringList(d.completedExerciseIds, 32),
        createdAt: timestampToDate(d.createdAt),
        lastSeenAt: timestampToDate(d.lastSeenAt),
      });
    },
    (error) => {
      console.warn('Participant listener unavailable:', error.message);
    }
  );
}

/** Teacher-only live list of connected anonymous participant codes. */
export function subscribeAllParticipants(
  onUpdate: (participants: ParticipantProfile[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'participants'), orderBy('lastSeenAt', 'desc'), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const rows: ParticipantProfile[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          code: typeof d.code === 'string' ? d.code : docSnap.id,
          grantedModules: sanitizeModuleList(d.grantedModules),
          level1CompletedModules: sanitizeModuleList(d.level1CompletedModules),
          level3UnlockedModules: sanitizeModuleList(d.level3UnlockedModules),
          completedExerciseIds: sanitizeStringList(d.completedExerciseIds, 32),
          createdAt: timestampToDate(d.createdAt),
          lastSeenAt: timestampToDate(d.lastSeenAt),
        };
      });
      onUpdate(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'participants');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/** Teacher-only per-student module release update. */
export async function updateParticipantGrantedModules(
  rawCode: string,
  grantedModules: PolyModuleId[]
): Promise<void> {
  const code = normalizeParticipantCode(rawCode);
  if (!isValidParticipantCode(code)) return;
  const path = `participants/${code}`;
  try {
    await updateDoc(doc(db, 'participants', code), {
      grantedModules: sanitizeModuleList(grantedModules),
      lastSeenAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteParticipantFromCloud(rawCode: string): Promise<void> {
  const code = normalizeParticipantCode(rawCode);
  if (!isValidParticipantCode(code)) return;
  const path = `participants/${code}`;
  try {
    await deleteDoc(doc(db, 'participants', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function clampNum(value: number | undefined, min: number, max: number): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/** Pushes a newly created SessionRecord to Firestore with strict blueprint validation bounds. */
export async function pushSessionRecordToCloud(record: SessionRecord): Promise<void> {
  const safeId = record.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (safeId.length < 8) return;

  const participantCode = normalizeParticipantCode(record.participantCode) || 'SEM-CODIGO';
  const payload: Record<string, unknown> = {
    id: safeId,
    timestamp: clip(record.timestamp, 40),
    participantCode: clip(participantCode, 24),
    module: ALL_MODULE_IDS.includes(record.module) ? record.module : 'like-terms',
    moduleLabel: clip(record.moduleLabel, 100),
    fadingLevel: record.fadingLevel,
    activityTitle: clip(record.activityTitle, 160),
    inputSummary: clip(record.inputSummary, 240),
    resultSummary: clip(record.resultSummary, 240),
    attempts: clampNum(record.attempts, 0, 500),
    errorCategories: sanitizeStringList(record.errorCategories, 20),
    hintsViewed: clampNum(record.hintsViewed, 0, 50),
    checkpointsPassed: clampNum(record.checkpointsPassed, 0, 50),
    conceptualRevisions: clampNum(record.conceptualRevisions, 0, 200),
    durationSeconds: clampNum(record.durationSeconds, 0, 86400),
    affectiveRating: record.affectiveRating ?? null,
    outcome: record.outcome === 'nao_concluido' ? 'nao_concluido' : 'resolvido',
    createdAt: serverTimestamp(),
  };

  if (typeof record.firstTrySteps === 'number') {
    payload.firstTrySteps = clampNum(record.firstTrySteps, 0, 50);
  }
  if (record.studentNote) {
    payload.studentNote = clip(record.studentNote, 400);
  }
  if (record.reflectionQuestion) {
    payload.reflectionQuestion = clip(record.reflectionQuestion, 260);
  }
  if (record.studentExplanation) {
    payload.studentExplanation = clip(record.studentExplanation, 400);
  }
  if (record.wrongInputs && record.wrongInputs.length > 0) {
    payload.wrongInputs = sanitizeStringList(record.wrongInputs, 20);
  }
  if (record.contingencyEvents && record.contingencyEvents.length > 0) {
    payload.contingencyEvents = sanitizeStringList(record.contingencyEvents, 20);
  }

  try {
    await setDoc(doc(db, 'sessionRecords', safeId), payload);
  } catch (error) {
    console.warn('Session record cloud sync deferred (offline or denied):', error instanceof Error ? error.message : error);
  }
}

/** Updates only post-completion feedback/reflection/contingency fields on an existing record. */
export async function updateSessionRecordFeedbackInCloud(
  recordId: string,
  patch: {
    affectiveRating?: AffectiveRating;
    studentNote?: string;
    reflectionQuestion?: string;
    studentExplanation?: string;
    contingencyEvents?: string[];
  }
): Promise<void> {
  const safeId = recordId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  if (safeId.length < 8) return;

  const cleanPatch: Record<string, unknown> = {};
  if ('affectiveRating' in patch) cleanPatch.affectiveRating = patch.affectiveRating ?? null;
  if ('studentNote' in patch) cleanPatch.studentNote = clip(patch.studentNote, 400);
  if ('reflectionQuestion' in patch) cleanPatch.reflectionQuestion = clip(patch.reflectionQuestion, 260);
  if ('studentExplanation' in patch) cleanPatch.studentExplanation = clip(patch.studentExplanation, 400);
  if ('contingencyEvents' in patch) {
    cleanPatch.contingencyEvents = sanitizeStringList(patch.contingencyEvents, 20);
  }
  if (Object.keys(cleanPatch).length === 0) return;

  try {
    await updateDoc(doc(db, 'sessionRecords', safeId), cleanPatch);
  } catch (error) {
    console.warn('Session record feedback sync skipped:', error instanceof Error ? error.message : error);
  }
}

/** Teacher-only live list of all sessionRecords across the class. */
export function subscribeCloudSessionRecords(
  onUpdate: (records: SessionRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'sessionRecords'), orderBy('createdAt', 'desc'), limit(500));
  return onSnapshot(
    q,
    (snap) => {
      const items: SessionRecord[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: typeof d.id === 'string' ? d.id : docSnap.id,
          timestamp: typeof d.timestamp === 'string' ? d.timestamp : new Date().toISOString(),
          participantCode: typeof d.participantCode === 'string' ? d.participantCode : '',
          module: ALL_MODULE_IDS.includes(d.module) ? d.module : 'like-terms',
          moduleLabel: typeof d.moduleLabel === 'string' ? d.moduleLabel : '',
          fadingLevel: (['level-1', 'level-2', 'level-3'].includes(d.fadingLevel)
            ? d.fadingLevel
            : 'level-1') as FadingLevel,
          activityTitle: typeof d.activityTitle === 'string' ? d.activityTitle : '',
          inputSummary: typeof d.inputSummary === 'string' ? d.inputSummary : '',
          resultSummary: typeof d.resultSummary === 'string' ? d.resultSummary : '',
          attempts: typeof d.attempts === 'number' ? d.attempts : 0,
          errorCategories: Array.isArray(d.errorCategories)
            ? (d.errorCategories as ErrorCategory[])
            : [],
          hintsViewed: typeof d.hintsViewed === 'number' ? d.hintsViewed : 0,
          checkpointsPassed: typeof d.checkpointsPassed === 'number' ? d.checkpointsPassed : 0,
          conceptualRevisions:
            typeof d.conceptualRevisions === 'number' ? d.conceptualRevisions : 0,
          firstTrySteps: typeof d.firstTrySteps === 'number' ? d.firstTrySteps : undefined,
          durationSeconds: typeof d.durationSeconds === 'number' ? d.durationSeconds : 0,
          affectiveRating: (d.affectiveRating ?? null) as AffectiveRating,
          studentNote: typeof d.studentNote === 'string' ? d.studentNote : undefined,
          reflectionQuestion:
            typeof d.reflectionQuestion === 'string' ? d.reflectionQuestion : undefined,
          studentExplanation:
            typeof d.studentExplanation === 'string' ? d.studentExplanation : undefined,
          outcome: d.outcome === 'nao_concluido' ? 'nao_concluido' : 'resolvido',
          wrongInputs: Array.isArray(d.wrongInputs) ? (d.wrongInputs as string[]) : undefined,
          contingencyEvents: Array.isArray(d.contingencyEvents)
            ? (d.contingencyEvents as string[])
            : undefined,
        };
      });
      onUpdate(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'sessionRecords');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

/** Teacher-only bulk delete helper for cloud sessionRecords (batched up to 400 per commit). */
export async function deleteAllCloudSessionRecords(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  try {
    for (let i = 0; i < ids.length; i += 400) {
      const batch = writeBatch(db);
      for (const id of ids.slice(i, i + 400)) {
        batch.delete(doc(db, 'sessionRecords', id));
      }
      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'sessionRecords');
  }
}

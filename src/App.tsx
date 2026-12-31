import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Lock,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import type {
  AffectiveRating,
  FadingLevel,
  PolyModuleId,
  SessionRecord,
  ViewId,
} from './types';
import { POLYNOMIAL_EXERCISES } from './data/polynomialExercises';
import { LevelOneScaffolding } from './components/LevelOneScaffolding';
import { LevelPracticeStage } from './components/LevelPracticeStage';
import { LevelThreeGateCard } from './components/LevelThreeGateCard';
import { TeacherWorkspace } from './components/TeacherWorkspace';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import {
  ALL_MODULE_IDS,
  isValidParticipantCode,
  normalizeParticipantCode,
  pushSessionRecordToCloud,
  subscribeClassroomSettings,
  subscribeMyParticipant,
  syncParticipantToCloud,
  updateSessionRecordFeedbackInCloud,
  type ParticipantProfile,
} from './services/classroomSyncService';

const STORAGE_KEY = 'central-exercicios-polinomios-v3';
const PARTICIPANT_KEY = 'central-exercicios-participante-v1';
const PROGRESS_KEY = 'central-exercicios-progresso-v1';
const COLLECTION_MODE_KEY = 'central-exercicios-modo-coleta-v1';
const UNLOCKED_MODULES_KEY = 'central-exercicios-modulos-liberados-v1';
const LEVEL1_DONE_KEY = 'central-exercicios-n1-concluidos-v1';
const LEVEL3_UNLOCKED_KEY = 'central-exercicios-n3-liberados-v1';

interface ModuleMeta {
  id: PolyModuleId;
  navLabel: string;
  title: string;
  description: string;
  notation: string;
  scope: string;
}

const MODULES: ModuleMeta[] = [
  {
    id: 'like-terms',
    navLabel: 'Semelhantes',
    title: 'Termos Semelhantes e Expressões Abertas',
    description:
      'Reconheça famílias literais pela mesma letra e expoente, opere apenas coeficientes e compreenda por que expressões algébricas permanecem abertas.',
    notation: '4x² + 3x − 2x² + 5 − x',
    scope: 'Módulo 01 · Base algébrica',
  },
  {
    id: 'add-sub',
    navLabel: 'Soma/Sub',
    title: 'Adição e Subtração de Polinômios',
    description:
      'Sequência estruturada em quatro passos: montagem com parênteses, jogo de sinais, agrupamento por famílias e redução final.',
    notation: '(5x² + 4x − 2) − (2x² − 3x + 4)',
    scope: 'Módulo 02 · Operações lineares',
  },
  {
    id: 'multiply',
    navLabel: 'Multiplicação',
    title: 'Multiplicação de Polinômios',
    description:
      'Propriedade distributiva entre monômios e polinômios com modelo geométrico de área, soma de expoentes e redução dos termos semelhantes.',
    notation: '(2x + 3) · (x − 4)',
    scope: 'Módulo 03 · Distributiva',
  },
  {
    id: 'division',
    navLabel: 'Divisão',
    title: 'Divisão de Polinômios',
    description:
      'Comece dividindo polinômio por monômio e avance gradualmente para o método da chave (polinômio por polinômio) com monitoramento passo a passo.',
    notation: '(6x² + 9x) ÷ 3x  →  (x² + 5x + 6) ÷ (x + 2)',
    scope: 'Módulo 04 · Monômio → Chave',
  },
];

const FADING_LEVELS: {
  id: FadingLevel;
  shortLabel: string;
  subtitle: string;
}[] = [
  {
    id: 'level-1',
    shortLabel: 'Nível 1 · Passo a Passo',
    subtitle: 'Exemplos guiados, uma decisão de cada vez',
  },
  {
    id: 'level-2',
    shortLabel: 'Nível 2 · Com Dicas',
    subtitle: 'Caderno + dicas quando precisar e figuras',
  },
  {
    id: 'level-3',
    shortLabel: 'Nível 3 · Desafio Solo',
    subtitle: 'Resolva sem dicas, no seu ritmo',
  },
];

function loadRecords(): SessionRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadParticipantCode(): string {
  try {
    return localStorage.getItem(PARTICIPANT_KEY) || '';
  } catch {
    return '';
  }
}

function loadProgressMap(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadModuleMap(storageKey: string): Record<string, PolyModuleId[]> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Record<string, PolyModuleId[]>;
  } catch {
    return {};
  }
}

function loadUnlockedModules(): PolyModuleId[] {
  try {
    const raw = localStorage.getItem(UNLOCKED_MODULES_KEY);
    if (!raw) return ALL_MODULE_IDS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return ALL_MODULE_IDS;
    const valid = new Set<PolyModuleId>(ALL_MODULE_IDS);
    return parsed.filter((m): m is PolyModuleId => typeof m === 'string' && valid.has(m as PolyModuleId));
  } catch {
    return ALL_MODULE_IDS;
  }
}

function mergeUniqueModules(a: PolyModuleId[], b: PolyModuleId[]): PolyModuleId[] {
  return Array.from(new Set<PolyModuleId>([...a, ...b]));
}

function mergeUniqueStrings(a: string[], b: string[]): string[] {
  return Array.from(new Set<string>([...a, ...b]));
}

const LEVEL_ORDER: Record<FadingLevel, number> = {
  'level-1': 1,
  'level-2': 2,
  'level-3': 3,
};

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [fadingLevel, setFadingLevel] = useState<FadingLevel>('level-1');
  const [records, setRecords] = useState<SessionRecord[]>(() => loadRecords());
  const recordsRef = useRef<SessionRecord[]>(records);
  const [participantCode, setParticipantCode] = useState<string>(() => loadParticipantCode());
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>(() =>
    loadProgressMap()
  );
  const [level1CompletedMap, setLevel1CompletedMap] = useState<Record<string, PolyModuleId[]>>(
    () => loadModuleMap(LEVEL1_DONE_KEY)
  );
  const [level3UnlockedMap, setLevel3UnlockedMap] = useState<Record<string, PolyModuleId[]>>(() =>
    loadModuleMap(LEVEL3_UNLOCKED_KEY)
  );
  const [collectionMode, setCollectionMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLECTION_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [unlockedModules, setUnlockedModules] = useState<PolyModuleId[]>(() =>
    loadUnlockedModules()
  );
  const [cloudConnected, setCloudConnected] = useState(false);
  const [myParticipant, setMyParticipant] = useState<ParticipantProfile | null>(null);
  const [codeWarning, setCodeWarning] = useState<string | null>(null);
  const [connectFeedback, setConnectFeedback] = useState<string | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [moduleLockNotice, setModuleLockNotice] = useState<string | null>(null);
  const [level2LockNotice, setLevel2LockNotice] = useState<string | null>(null);
  const [showLevel3Gate, setShowLevel3Gate] = useState(false);
  const [hasEnteredSession, setHasEnteredSession] = useState<boolean>(() =>
    isValidParticipantCode(normalizeParticipantCode(loadParticipantCode()))
  );

  const normalizedParticipantCode = useMemo(
    () => normalizeParticipantCode(participantCode),
    [participantCode]
  );
  const progressBucketKey = normalizedParticipantCode || '__anon__';

  const currentCompletedIds = useMemo(
    () =>
      mergeUniqueStrings(
        progressMap[progressBucketKey] || [],
        myParticipant?.completedExerciseIds || []
      ),
    [progressMap, progressBucketKey, myParticipant]
  );

  const activeL1Done = useMemo(
    () =>
      mergeUniqueModules(
        level1CompletedMap[progressBucketKey] || [],
        myParticipant?.level1CompletedModules || []
      ),
    [level1CompletedMap, progressBucketKey, myParticipant]
  );

  const activeL3Unlocked = useMemo(
    () =>
      mergeUniqueModules(
        level3UnlockedMap[progressBucketKey] || [],
        myParticipant?.level3UnlockedModules || []
      ),
    [level3UnlockedMap, progressBucketKey, myParticipant]
  );

  useEffect(() => {
    recordsRef.current = records;
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota issues gracefully
    }
  }, [records]);

  useEffect(() => {
    try {
      localStorage.setItem(PARTICIPANT_KEY, participantCode);
    } catch {
      // Ignore storage errors gracefully
    }
  }, [participantCode]);

  useEffect(() => {
    try {
      localStorage.setItem(PROGRESS_KEY, JSON.stringify(progressMap));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [progressMap]);

  useEffect(() => {
    try {
      localStorage.setItem(LEVEL1_DONE_KEY, JSON.stringify(level1CompletedMap));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [level1CompletedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(LEVEL3_UNLOCKED_KEY, JSON.stringify(level3UnlockedMap));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [level3UnlockedMap]);

  useEffect(() => {
    try {
      localStorage.setItem(COLLECTION_MODE_KEY, String(collectionMode));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [collectionMode]);

  useEffect(() => {
    try {
      localStorage.setItem(UNLOCKED_MODULES_KEY, JSON.stringify(unlockedModules));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [unlockedModules]);

  // Live classroom settings subscription (Mode Coleta + global unlocked modules)
  useEffect(() => {
    return subscribeClassroomSettings((settings) => {
      setCollectionMode(settings.collectionMode);
      setUnlockedModules(settings.unlockedModules);
    }, setCloudConnected);
  }, []);

  // Live subscription to the current anonymous participant doc (picks up per-student unlocks)
  useEffect(() => {
    if (!isValidParticipantCode(normalizedParticipantCode)) {
      setMyParticipant(null);
      return;
    }
    return subscribeMyParticipant(normalizedParticipantCode, setMyParticipant);
  }, [normalizedParticipantCode]);

  const isModuleOpen = (moduleId: PolyModuleId): boolean => {
    if (!collectionMode) return true;
    if (unlockedModules.includes(moduleId)) return true;
    return myParticipant?.grantedModules.includes(moduleId) ?? false;
  };

  const getL2IdsForModule = (moduleId: PolyModuleId): string[] =>
    POLYNOMIAL_EXERCISES.filter((e) => e.module === moduleId && e.level === 'level-2').map(
      (e) => e.id
    );

  const recommendsLevel3For = (moduleId: PolyModuleId): boolean => {
    const l2Ids = getL2IdsForModule(moduleId);
    if (l2Ids.length === 0) return false;
    const done = l2Ids.filter((id) => currentCompletedIds.includes(id)).length;
    return done >= Math.ceil(l2Ids.length * 0.75);
  };

  const isLevel2UnlockedFor = (moduleId: PolyModuleId): boolean =>
    !collectionMode || activeL1Done.includes(moduleId);

  const isLevel3UnlockedFor = (moduleId: PolyModuleId): boolean =>
    !collectionMode || recommendsLevel3For(moduleId) || activeL3Unlocked.includes(moduleId);

  const handleConnectParticipant = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawTrimmed = participantCode.trim();
    if (!rawTrimmed) {
      setCodeWarning('Digite o apelido do seu cartão antes de entrar.');
      setConnectFeedback(null);
      return;
    }
    if (!/^[A-Za-z0-9 _-]{2,24}$/.test(rawTrimmed)) {
      setCodeWarning(
        'Opa! Use de 2 a 24 letras (sem acento), números, hífen ou underline — sem emoji, igualzinho ao seu cartão.'
      );
      setConnectFeedback(null);
      return;
    }
    const cleaned = normalizeParticipantCode(rawTrimmed);
    if (!isValidParticipantCode(cleaned)) {
      setCodeWarning(
        'Use de 2 a 24 letras (sem acento), números, hífen ou underline — igualzinho ao seu cartão.'
      );
      setConnectFeedback(null);
      return;
    }
    setParticipantCode(cleaned);
    setCodeWarning(null);
    setModuleLockNotice(null);
    setConnecting(true);
    try {
      await syncParticipantToCloud(cleaned, {
        level1CompletedModules: mergeUniqueModules(
          level1CompletedMap[cleaned] || [],
          myParticipant?.level1CompletedModules || []
        ),
        level3UnlockedModules: mergeUniqueModules(
          level3UnlockedMap[cleaned] || [],
          myParticipant?.level3UnlockedModules || []
        ),
        completedExerciseIds: mergeUniqueStrings(
          progressMap[cleaned] || [],
          myParticipant?.completedExerciseIds || []
        ),
      });
      setHasEnteredSession(true);
      setConnectFeedback(
        cloudConnected
          ? `Tudo pronto, ${cleaned}! Escolha um módulo liberado para começar.`
          : `Apelido ${cleaned} salvo neste aparelho (modo offline).`
      );
    } finally {
      setConnecting(false);
    }
  };

  const handleSwitchParticipant = () => {
    setHasEnteredSession(false);
    setActiveView('home');
    setModuleLockNotice(null);
    setLevel2LockNotice(null);
    setConnectFeedback(null);
    setCodeWarning(null);
    window.setTimeout(() => {
      document.getElementById('participant-code-input')?.focus();
    }, 40);
  };

  const handleMarkCompleted = (exerciseId: string) => {
    const nextIds = mergeUniqueStrings(currentCompletedIds, [exerciseId]);
    setProgressMap((prev) => {
      const existing = prev[progressBucketKey] || [];
      if (existing.includes(exerciseId)) return prev;
      return {
        ...prev,
        [progressBucketKey]: [...existing, exerciseId],
      };
    });
    if (isValidParticipantCode(normalizedParticipantCode)) {
      void syncParticipantToCloud(normalizedParticipantCode, {
        level1CompletedModules: activeL1Done,
        level3UnlockedModules: activeL3Unlocked,
        completedExerciseIds: nextIds,
      });
    }
  };

  const handleLevelOneCompleted = (moduleId: PolyModuleId) => {
    const nextL1 = mergeUniqueModules(activeL1Done, [moduleId]);
    setLevel1CompletedMap((prev) => {
      const existing = prev[progressBucketKey] || [];
      if (existing.includes(moduleId)) return prev;
      return {
        ...prev,
        [progressBucketKey]: [...existing, moduleId],
      };
    });
    setLevel2LockNotice(null);
    if (isValidParticipantCode(normalizedParticipantCode)) {
      void syncParticipantToCloud(normalizedParticipantCode, {
        level1CompletedModules: nextL1,
        level3UnlockedModules: activeL3Unlocked,
        completedExerciseIds: currentCompletedIds,
      });
    }
  };

  const handleLevel3GatePassed = (moduleId: PolyModuleId) => {
    const nextL3 = mergeUniqueModules(activeL3Unlocked, [moduleId]);
    setLevel3UnlockedMap((prev) => {
      const existing = prev[progressBucketKey] || [];
      if (existing.includes(moduleId)) return prev;
      return {
        ...prev,
        [progressBucketKey]: [...existing, moduleId],
      };
    });
    setShowLevel3Gate(false);
    setLevel2LockNotice(null);
    setFadingLevel('level-3');
    if (isValidParticipantCode(normalizedParticipantCode)) {
      void syncParticipantToCloud(normalizedParticipantCode, {
        level1CompletedModules: activeL1Done,
        level3UnlockedModules: nextL3,
        completedExerciseIds: currentCompletedIds,
      });
    }
  };

  const handleRecordCompleted = (
    payload: Omit<SessionRecord, 'id' | 'timestamp' | 'affectiveRating' | 'studentNote'>
  ): string => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const next: SessionRecord = {
      ...payload,
      id,
      timestamp: new Date().toISOString(),
      affectiveRating: null,
    };
    setRecords((prev) => [next, ...prev]);
    void pushSessionRecordToCloud(next);
    return id;
  };

  const handleUpdateAffective = (
    id: string,
    rating: Exclude<AffectiveRating, null>,
    note?: string
  ) => {
    setRecords((prev) =>
      prev.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              affectiveRating: rating,
              studentNote: note,
            }
          : rec
      )
    );
    void updateSessionRecordFeedbackInCloud(id, {
      affectiveRating: rating,
      studentNote: note,
    });
  };

  const handleUpdateReflection = (id: string, question: string, explanation: string) => {
    setRecords((prev) =>
      prev.map((rec) =>
        rec.id === id
          ? {
              ...rec,
              reflectionQuestion: question,
              studentExplanation: explanation,
            }
          : rec
      )
    );
    void updateSessionRecordFeedbackInCloud(id, {
      reflectionQuestion: question,
      studentExplanation: explanation,
    });
  };

  const handleAppendContingencyEvent = (id: string, event: string) => {
    const current = recordsRef.current.find((rec) => rec.id === id);
    const existing = current?.contingencyEvents || [];
    if (existing.includes(event)) return;
    const nextEvents = [...existing, event];
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.id !== id) return rec;
        return {
          ...rec,
          contingencyEvents: nextEvents,
        };
      })
    );
    void updateSessionRecordFeedbackInCloud(id, {
      contingencyEvents: nextEvents,
    });
  };

  const handleClearRecords = () => {
    setRecords([]);
  };

  const handleUpdateClassroomSettings = (
    nextCollectionMode: boolean,
    nextUnlockedModules: PolyModuleId[]
  ) => {
    setCollectionMode(nextCollectionMode);
    setUnlockedModules(nextUnlockedModules);
  };

  const selectFadingLevel = (moduleId: PolyModuleId, targetLevel: FadingLevel) => {
    setLevel2LockNotice(null);

    // Backward navigation is always free
    if (LEVEL_ORDER[targetLevel] <= LEVEL_ORDER[fadingLevel] && !showLevel3Gate) {
      setShowLevel3Gate(false);
      setFadingLevel(targetLevel);
      return;
    }

    if (targetLevel === 'level-1') {
      setShowLevel3Gate(false);
      setFadingLevel('level-1');
      return;
    }

    if (targetLevel === 'level-2') {
      if (!isLevel2UnlockedFor(moduleId)) {
        setShowLevel3Gate(false);
        setFadingLevel('level-1');
        setLevel2LockNotice('Conclua 1 exemplo no Nível 1 para liberar o Nível 2.');
        return;
      }
      setShowLevel3Gate(false);
      setFadingLevel('level-2');
      return;
    }

    // targetLevel === 'level-3'
    if (!isLevel3UnlockedFor(moduleId)) {
      setFadingLevel('level-3');
      setShowLevel3Gate(true);
      return;
    }
    setShowLevel3Gate(false);
    setFadingLevel('level-3');
  };

  const openModule = (moduleId: PolyModuleId, level: FadingLevel = 'level-1') => {
    setLevel2LockNotice(null);
    setShowLevel3Gate(false);

    if (collectionMode && !isValidParticipantCode(normalizedParticipantCode)) {
      setHasEnteredSession(false);
      setCodeWarning('Digite o apelido do seu cartão e toque em Entrar nos módulos.');
      setActiveView('home');
      window.setTimeout(() => {
        document.getElementById('participant-code-input')?.focus();
      }, 40);
      return;
    }

    if (!isModuleOpen(moduleId)) {
      const targetMeta = MODULES.find((m) => m.id === moduleId);
      setModuleLockNotice(
        `O módulo "${targetMeta?.title ?? 'selecionado'}" ainda está aguardando liberação pelo professor.`
      );
      setActiveView('home');
      return;
    }

    setCodeWarning(null);
    setModuleLockNotice(null);
    setActiveView(moduleId);

    if (collectionMode && isValidParticipantCode(normalizedParticipantCode) && !myParticipant) {
      void syncParticipantToCloud(normalizedParticipantCode, {
        level1CompletedModules: activeL1Done,
        level3UnlockedModules: activeL3Unlocked,
        completedExerciseIds: currentCompletedIds,
      });
    }

    if (level === 'level-2' && !isLevel2UnlockedFor(moduleId)) {
      setFadingLevel('level-1');
      setLevel2LockNotice('Conclua 1 exemplo no Nível 1 para liberar o Nível 2.');
      return;
    }
    if (level === 'level-3' && !isLevel3UnlockedFor(moduleId)) {
      setFadingLevel('level-3');
      setShowLevel3Gate(true);
      return;
    }
    setFadingLevel(level);
  };

  const activeModuleMeta = MODULES.find((m) => m.id === activeView);
  const activeModuleL2Ids = useMemo(() => {
    if (!activeModuleMeta) return [];
    return getL2IdsForModule(activeModuleMeta.id);
  }, [activeModuleMeta]);
  const activeModuleL2Done = useMemo(
    () => activeModuleL2Ids.filter((id) => currentCompletedIds.includes(id)).length,
    [activeModuleL2Ids, currentCompletedIds]
  );
  const recommendsLevel3 =
    activeModuleL2Ids.length > 0 && activeModuleL2Done >= Math.ceil(activeModuleL2Ids.length * 0.75);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('home')}
            className="font-bold text-lg tracking-tight text-[#1B4F72] hover:text-[#154360] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Central de Exercícios
          </button>

          {/* Zone 2: 4 concise single-line nav links (shown only after entering session) */}
          {hasEnteredSession && (
            <nav
              aria-label="Módulos de polinômios"
              className="hidden md:flex items-center gap-6 text-sm font-medium"
            >
              {MODULES.map((mod) => {
                const isActive = activeView === mod.id;
                const open = isModuleOpen(mod.id);
                return (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => openModule(mod.id, 'level-1')}
                    className={`inline-flex items-center gap-1 py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                      isActive
                        ? 'border-[#1B4F72] text-[#1B4F72]'
                        : open
                          ? 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                          : 'border-transparent text-slate-400 hover:text-slate-600'
                    }`}
                  >
                    {!open && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                    {mod.navLabel}
                  </button>
                );
              })}
            </nav>
          )}

          {/* Zone 3: Discreet protected Teacher/Researcher access */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('records')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                activeView === 'records'
                  ? 'bg-[#1B4F72] border-[#1B4F72] text-white'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              Área do Professor
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeView === 'home' && !hasEnteredSession && (
          <div className="min-h-[calc(100vh-14rem)] flex flex-col items-center justify-center py-6 sm:py-12">
            <section
              aria-labelledby="entry-screen-title"
              className="w-full max-w-lg bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
            >
              <div className="space-y-2 text-center">
                <p className="text-xs font-semibold text-[#1B4F72]">
                  Operações com Polinômios · 8º ano
                </p>
                <h1
                  id="entry-screen-title"
                  className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight"
                >
                  Fala, lenda! 🫡
                </h1>
                <label
                  htmlFor="participant-code-input"
                  className="block text-sm sm:text-base text-slate-600 leading-relaxed"
                >
                  Digite abaixo o seu apelido de pesquisa (igualzinho ao do seu cartão, sem acento e
                  sem emoji):
                </label>
              </div>

              <form onSubmit={handleConnectParticipant} className="space-y-4">
                <input
                  id="participant-code-input"
                  type="text"
                  maxLength={24}
                  autoComplete="off"
                  autoCapitalize="characters"
                  value={participantCode}
                  onChange={(e) => {
                    setParticipantCode(e.target.value.toUpperCase());
                    if (codeWarning) setCodeWarning(null);
                  }}
                  placeholder="Ex: 8A-01"
                  className={`w-full rounded-xl border px-4 py-3.5 text-center font-mono text-lg font-bold tracking-wide text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100 ${
                    codeWarning ? 'border-amber-500 bg-amber-50/40' : 'border-slate-300 bg-slate-50'
                  }`}
                />

                {codeWarning && (
                  <p
                    role="alert"
                    className="text-xs sm:text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5 text-center"
                  >
                    {codeWarning}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={connecting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 text-sm sm:text-base font-semibold rounded-xl bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-60 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
                >
                  {connecting ? 'Conectando...' : 'Entrar nos módulos'}
                  {!connecting && <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />}
                </button>
              </form>

              <p className="text-xs text-slate-500 text-center">
                Não coloque seu nome completo. Seu progresso fica salvo nesse apelido.
              </p>
            </section>

            <div className="mt-6">
              <PWAInstallButton />
            </div>
          </div>
        )}

        {activeView === 'home' && hasEnteredSession && (
          <div className="space-y-8">
            {/* Compact Active Participant Bar */}
            <section
              aria-label="Apelido de pesquisa conectado"
              className="bg-white border border-slate-200 rounded-xl px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="inline-flex items-center gap-2.5 text-sm text-slate-700 min-w-0">
                <UserCheck className="w-4 h-4 text-[#1B4F72] shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Apelido:{' '}
                  <strong className="font-mono text-slate-900">
                    {normalizedParticipantCode || participantCode}
                  </strong>
                </span>
              </div>
              <button
                type="button"
                onClick={handleSwitchParticipant}
                className="text-xs sm:text-sm font-semibold text-[#1B4F72] hover:underline whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
              >
                Trocar apelido
              </button>
            </section>

            {connectFeedback && (
              <p
                role="status"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
              >
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-700" aria-hidden="true" />
                {connectFeedback}
              </p>
            )}

            {moduleLockNotice && (
              <p
                role="alert"
                className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5"
              >
                <Lock className="w-4 h-4 shrink-0 text-amber-700" aria-hidden="true" />
                {moduleLockNotice}
              </p>
            )}

            {/* Hero + PWA Install */}
            <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#1B4F72]">
                  Operações com Polinômios · 8º ano do Ensino Fundamental
                </p>
                <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                  Escolha um módulo para começar
                </h1>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  Cada módulo avança em três níveis: primeiro exemplos guiados passo a passo, depois
                  prática no caderno com dicas e figuras e, por fim, desafios sem dicas.
                </p>
              </div>
              <div className="shrink-0">
                <PWAInstallButton />
              </div>
            </section>

            {/* 4 Focused Polynomial Modules */}
            <section
              aria-label="Módulos de operações com polinômios"
              className="grid grid-cols-1 md:grid-cols-2 gap-6"
            >
              {MODULES.map((mod, index) => {
                const modExercises = POLYNOMIAL_EXERCISES.filter((e) => e.module === mod.id);
                const doneCount = modExercises.filter((e) =>
                  currentCompletedIds.includes(e.id)
                ).length;
                const open = isModuleOpen(mod.id);

                return (
                  <div
                    key={mod.id}
                    className={`rounded-xl p-6 sm:p-7 border transition-colors flex flex-col justify-between ${
                      open
                        ? 'bg-white border-slate-200 hover:border-[#2874A6]'
                        : 'bg-slate-50/90 border-slate-200/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                        <span>{mod.scope}</span>
                        {open ? (
                          <span className="font-mono tabular-nums">
                            {doneCount > 0
                              ? `${doneCount}/${modExercises.length} concluídas`
                              : `0${index + 1}`}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                            <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />
                            Aguardando liberação
                          </span>
                        )}
                      </div>

                      <h2 className={`mt-3 text-xl font-bold ${open ? 'text-slate-900' : 'text-slate-600'}`}>
                        {mod.title}
                      </h2>

                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 space-y-4">
                      <p className={`font-mono text-sm truncate ${open ? 'text-[#1B4F72]' : 'text-slate-400'}`}>
                        {mod.notation}
                      </p>

                      {open ? (
                        <div className="grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => openModule(mod.id, 'level-1')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
                          >
                            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Nível 1 · Passo a Passo
                          </button>
                          <button
                            type="button"
                            onClick={() => openModule(mod.id, 'level-2')}
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-slate-100 text-slate-800 hover:bg-slate-200 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
                          >
                            <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                            Praticar
                            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openModule(mod.id, 'level-1')}
                          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-amber-300 hover:text-amber-900 transition-colors"
                        >
                          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                          Aguardando liberação do professor
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          </div>
        )}

        {activeView !== 'home' && (
          <div className="space-y-6">
            {/* Top Workspace Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => setActiveView('home')}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#1B4F72] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Voltar ao menu
              </button>

              {participantCode && activeView !== 'records' && (
                <p className="text-xs font-mono text-slate-500">
                  Participante: <strong className="text-slate-800">{participantCode}</strong>
                </p>
              )}
            </div>

            {/* Mobile Module Bar */}
            {activeView !== 'records' && (
              <div className="flex md:hidden items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
                {MODULES.map((mod) => {
                  const open = isModuleOpen(mod.id);
                  return (
                    <button
                      key={mod.id}
                      type="button"
                      onClick={() => openModule(mod.id, 'level-1')}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                        activeView === mod.id
                          ? 'bg-white text-[#1B4F72] shadow-xs'
                          : open
                            ? 'text-slate-600'
                            : 'text-slate-400'
                      }`}
                    >
                      {!open && <Lock className="w-3 h-3 shrink-0" aria-hidden="true" />}
                      {mod.navLabel}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3-Level Progressive Fading Track */}
            {activeModuleMeta && (
              <div className="space-y-5">
                <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{activeModuleMeta.scope}</p>
                      <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                        {activeModuleMeta.title}
                      </h1>
                    </div>
                    <p className="text-xs text-slate-500">
                      Escolha seu nível e avance no seu ritmo
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Níveis do módulo"
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                  >
                    {FADING_LEVELS.map((lvl) => {
                      const active = fadingLevel === lvl.id;
                      const locked =
                        collectionMode &&
                        ((lvl.id === 'level-2' && !isLevel2UnlockedFor(activeModuleMeta.id)) ||
                          (lvl.id === 'level-3' && !isLevel3UnlockedFor(activeModuleMeta.id)));
                      const Icon =
                        lvl.id === 'level-1'
                          ? Compass
                          : lvl.id === 'level-2'
                            ? BookOpen
                            : ShieldCheck;
                      return (
                        <button
                          key={lvl.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => selectFadingLevel(activeModuleMeta.id, lvl.id)}
                          className={`text-left px-4 py-3 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                            active
                              ? 'bg-[#1B4F72] border-[#1B4F72] text-white'
                              : locked
                                ? 'bg-slate-50 border-slate-200 text-slate-500 hover:bg-white hover:border-amber-300'
                                : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-white hover:border-[#2874A6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold">
                            <span className="inline-flex items-center gap-2">
                              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>{lvl.shortLabel}</span>
                            </span>
                            {locked && (
                              <Lock
                                className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-sky-200' : 'text-amber-700'}`}
                                aria-label="Nível com verificação"
                              />
                            )}
                          </div>
                          <p
                            className={`mt-1 text-xs leading-snug ${
                              active ? 'text-sky-100' : 'text-slate-500'
                            }`}
                          >
                            {locked && lvl.id === 'level-3'
                              ? 'Libera com 75% do N2 ou Verificação Rápida'
                              : locked && lvl.id === 'level-2'
                                ? 'Conclua 1 exemplo no Nível 1'
                                : lvl.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {level2LockNotice && fadingLevel === 'level-1' && (
                    <div
                      role="alert"
                      className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Lock className="w-3.5 h-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                        {level2LockNotice}
                      </span>
                      <button
                        type="button"
                        onClick={() => setLevel2LockNotice(null)}
                        className="font-semibold text-amber-900 hover:underline whitespace-nowrap shrink-0"
                      >
                        Entendi
                      </button>
                    </div>
                  )}

                  {fadingLevel === 'level-2' && recommendsLevel3 && (
                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#154360] bg-[#F8FBFE] border border-[#2874A6]/25 rounded-lg px-3.5 py-2.5">
                      <span>
                        Mandou bem! Você já concluiu{' '}
                        <strong className="font-mono">{activeModuleL2Done}/{activeModuleL2Ids.length}</strong>{' '}
                        questões do Nível 2. O Nível 3 já está liberado!
                      </span>
                      <button
                        type="button"
                        onClick={() => selectFadingLevel(activeModuleMeta.id, 'level-3')}
                        className="inline-flex items-center gap-1 font-semibold text-[#1B4F72] hover:underline whitespace-nowrap shrink-0"
                      >
                        Ir ao Nível 3
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>

                {fadingLevel === 'level-1' ? (
                  <LevelOneScaffolding
                    key={`l1-${activeModuleMeta.id}`}
                    module={activeModuleMeta.id}
                    moduleLabel={activeModuleMeta.title}
                    participantCode={participantCode}
                    collectionMode={collectionMode}
                    onRecordCompleted={handleRecordCompleted}
                    onUpdateAffective={handleUpdateAffective}
                    onUpdateReflection={handleUpdateReflection}
                    onLevelOneCompleted={() => handleLevelOneCompleted(activeModuleMeta.id)}
                    onAdvanceToLevel2={() => {
                      setLevel2LockNotice(null);
                      setShowLevel3Gate(false);
                      setFadingLevel('level-2');
                    }}
                  />
                ) : fadingLevel === 'level-3' && showLevel3Gate ? (
                  <LevelThreeGateCard
                    key={`l3-gate-${activeModuleMeta.id}`}
                    module={activeModuleMeta.id}
                    moduleLabel={activeModuleMeta.title}
                    participantCode={participantCode}
                    onUnlockLevel3={() => handleLevel3GatePassed(activeModuleMeta.id)}
                    onGoToLevel2={() => selectFadingLevel(activeModuleMeta.id, 'level-2')}
                    onGoToLevel1={() => selectFadingLevel(activeModuleMeta.id, 'level-1')}
                    onRecordCompleted={handleRecordCompleted}
                  />
                ) : (
                  <LevelPracticeStage
                    key={`${fadingLevel}-${activeModuleMeta.id}`}
                    module={activeModuleMeta.id}
                    moduleLabel={activeModuleMeta.title}
                    level={fadingLevel}
                    participantCode={participantCode}
                    completedIds={currentCompletedIds}
                    onMarkCompleted={handleMarkCompleted}
                    onRecordCompleted={handleRecordCompleted}
                    onUpdateAffective={handleUpdateAffective}
                    onUpdateReflection={handleUpdateReflection}
                    onAppendContingencyEvent={handleAppendContingencyEvent}
                    onAdvanceToLevel3={
                      fadingLevel === 'level-2'
                        ? () => selectFadingLevel(activeModuleMeta.id, 'level-3')
                        : undefined
                    }
                    onReturnToLevel2={
                      fadingLevel === 'level-3'
                        ? () => selectFadingLevel(activeModuleMeta.id, 'level-2')
                        : undefined
                    }
                  />
                )}
              </div>
            )}

            {activeView === 'records' && (
              <TeacherWorkspace
                records={records}
                onClearRecords={handleClearRecords}
                collectionMode={collectionMode}
                unlockedModules={unlockedModules}
                cloudConnected={cloudConnected}
                onUpdateClassroomSettings={handleUpdateClassroomSettings}
              />
            )}
          </div>
        )}
      </main>

      {/* Quiet Academic Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>Central de Exercícios · Operações com Polinômios (8º ano) · Prof. Isaac</p>
          <p>Aplicativo web instalável (PWA) · Uso offline disponível</p>
        </div>
      </footer>

      <OfflineIndicator />
    </div>
  );
}

import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Database,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
  Trash2,
  Users,
} from 'lucide-react';
import type { PolyModuleId, SessionRecord } from '../types';
import { SessionDataView } from './SessionDataView';
import {
  appendEntryToCdeDocument,
  CDE_DOC_TITLE,
  createCdeDocument,
  extractGoogleDocId,
  findCdeDocument,
  initWorkspaceAuth,
  replaceFullCdeDocument,
  saveLinkedDocLocally,
  signInWithGoogleWorkspace,
  signOutWorkspace,
  verifyDocById,
  WorkspaceApiDisabledError,
  type LinkedCdeDoc,
} from '../services/googleDocsService';
import {
  ALL_MODULE_IDS,
  deleteAllCloudSessionRecords,
  deleteParticipantFromCloud,
  isAuthorizedTeacher,
  saveClassroomSettings,
  subscribeAllParticipants,
  subscribeCloudSessionRecords,
  updateParticipantGrantedModules,
  type ParticipantProfile,
} from '../services/classroomSyncService';
import {
  buildAppendUpdateEntry,
  buildFullResearchDocument,
} from '../data/cdeResearchDoc';
import { TEACHER_ADMIN_EMAIL } from '../firebase';

const TEACHER_PIN_KEY = 'central-exercicios-pin-v1';
const DEFAULT_PIN = '2026';

const MODULE_SHORT_LABELS: Record<PolyModuleId, string> = {
  'like-terms': 'M1 · Semelhantes',
  'add-sub': 'M2 · Soma/Sub',
  multiply: 'M3 · Multiplicação',
  division: 'M4 · Divisão',
};

const MODULE_TINY_LABELS: Record<PolyModuleId, string> = {
  'like-terms': 'M1',
  'add-sub': 'M2',
  multiply: 'M3',
  division: 'M4',
};

interface TeacherWorkspaceProps {
  records: SessionRecord[];
  onClearRecords: () => void;
  collectionMode: boolean;
  unlockedModules: PolyModuleId[];
  cloudConnected: boolean;
  onUpdateClassroomSettings: (
    nextCollectionMode: boolean,
    nextUnlockedModules: PolyModuleId[]
  ) => void;
}

type TeacherTab = 'data' | 'classroom' | 'docs';
type PendingMutation = 'create' | 'append' | 'replace' | null;

function loadTeacherPin(): string {
  try {
    return localStorage.getItem(TEACHER_PIN_KEY) || DEFAULT_PIN;
  } catch {
    return DEFAULT_PIN;
  }
}

function formatRelativeTime(date?: Date | null): string {
  if (!date) return '—';
  const diffSec = Math.max(0, Math.round((Date.now() - date.getTime()) / 1000));
  if (diffSec < 60) return 'agora há pouco';
  if (diffSec < 3600) return `há ${Math.round(diffSec / 60)} min`;
  return date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
}

export function TeacherWorkspace({
  records,
  onClearRecords,
  collectionMode,
  unlockedModules,
  cloudConnected,
  onUpdateClassroomSettings,
}: TeacherWorkspaceProps) {
  const [savedPin, setSavedPin] = useState<string>(() => loadTeacherPin());
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TeacherTab>('classroom');

  // PIN change controls
  const [editingPin, setEditingPin] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [pinUpdatedMsg, setPinUpdatedMsg] = useState(false);

  // Google Workspace Auth & Docs state (shared with Cloud Firestore teacher session)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Live Cloud Classroom & Records state (teacher-only)
  const [cloudParticipants, setCloudParticipants] = useState<ParticipantProfile[]>([]);
  const [cloudRecords, setCloudRecords] = useState<SessionRecord[]>([]);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [updatingParticipantCode, setUpdatingParticipantCode] = useState<string | null>(null);

  const [isLoadingDoc, setIsLoadingDoc] = useState(false);
  const [linkedDoc, setLinkedDoc] = useState<LinkedCdeDoc | null>(null);
  const [linkUrlInput, setLinkUrlInput] = useState('');
  const [docError, setDocError] = useState<string | null>(null);
  const [apiActivationUrl, setApiActivationUrl] = useState<string | null>(null);
  const [docSuccess, setDocSuccess] = useState<string | null>(null);
  const [customNote, setCustomNote] = useState('');
  const [pendingMutation, setPendingMutation] = useState<PendingMutation>(null);
  const [isSyncingDoc, setIsSyncingDoc] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const teacherAuthenticated = Boolean(user && isAuthorizedTeacher());

  const handleWorkspaceError = (err: unknown, fallbackMessage: string) => {
    if (err instanceof Error && err.message === 'AUTH_EXPIRED') {
      setNeedsAuth(true);
      setToken(null);
      setAuthNotice('Sua sessão com o Google expirou. Entre novamente para continuar.');
      return;
    }
    if (err instanceof WorkspaceApiDisabledError) {
      setDocError(
        `A ${err.apiName} precisa ser ativada uma única vez no seu projeto Google Cloud para liberar a criação e edição direta do documento.`
      );
      setApiActivationUrl(
        err.activationUrl ||
          'https://console.cloud.google.com/apis/library/docs.googleapis.com?project=gen-lang-client-0466178069'
      );
      return;
    }
    setApiActivationUrl(null);
    setDocError(err instanceof Error ? err.message : fallbackMessage);
  };

  const fetchDocStatus = async (accessToken: string) => {
    setIsLoadingDoc(true);
    setDocError(null);
    setApiActivationUrl(null);
    try {
      const found = await findCdeDocument(accessToken);
      setLinkedDoc(found);
    } catch (err) {
      handleWorkspaceError(err, 'Não foi possível verificar o documento no Google Docs.');
    } finally {
      setIsLoadingDoc(false);
    }
  };

  useEffect(() => {
    const unsubscribe = initWorkspaceAuth(
      (signedInUser, accessToken) => {
        setUser(signedInUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
        void fetchDocStatus(accessToken);
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Subscribe to teacher-only live collections ONLY when unlocked AND verified as teacher
  useEffect(() => {
    if (!unlocked || !teacherAuthenticated) {
      setCloudParticipants([]);
      setCloudRecords([]);
      setCloudError(null);
      return;
    }

    const unsubParticipants = subscribeAllParticipants(
      (rows) => {
        setCloudParticipants(rows);
        setCloudError(null);
      },
      (err) => {
        setCloudError(
          `Não foi possível carregar os códigos da turma: ${err.message.slice(0, 120)}`
        );
      }
    );

    const unsubRecords = subscribeCloudSessionRecords(
      (items) => {
        setCloudRecords(items);
        setCloudError(null);
      },
      (err) => {
        setCloudError(
          `Não foi possível carregar os registros da nuvem: ${err.message.slice(0, 120)}`
        );
      }
    );

    return () => {
      unsubParticipants();
      unsubRecords();
    };
  }, [unlocked, teacherAuthenticated]);

  const effectiveRecords = teacherAuthenticated ? cloudRecords : records;

  const flashCloudNotice = (msg: string) => {
    setCloudNotice(msg);
    window.setTimeout(() => setCloudNotice(null), 3200);
  };

  const handleSaveSettings = async (
    nextCollectionMode: boolean,
    nextUnlockedModules: PolyModuleId[]
  ) => {
    onUpdateClassroomSettings(nextCollectionMode, nextUnlockedModules);
    if (!teacherAuthenticated) {
      flashCloudNotice('Alterado apenas neste aparelho. Entre com Google para aplicar a toda a turma.');
      return;
    }
    setIsSavingSettings(true);
    setCloudError(null);
    try {
      await saveClassroomSettings(nextCollectionMode, nextUnlockedModules);
      flashCloudNotice('Configuração enviada em tempo real para todos os aparelhos!');
    } catch (err) {
      setCloudError(
        err instanceof Error
          ? err.message
          : 'Erro ao salvar configuração da turma na nuvem.'
      );
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handleToggleGlobalModule = (moduleId: PolyModuleId) => {
    const isUnlocked = unlockedModules.includes(moduleId);
    const next = isUnlocked
      ? unlockedModules.filter((id) => id !== moduleId)
      : [...unlockedModules, moduleId];
    void handleSaveSettings(collectionMode, next);
  };

  const handleToggleStudentModule = async (
    participant: ParticipantProfile,
    moduleId: PolyModuleId
  ) => {
    if (!teacherAuthenticated) return;
    const has = participant.grantedModules.includes(moduleId);
    const next = has
      ? participant.grantedModules.filter((id) => id !== moduleId)
      : [...participant.grantedModules, moduleId];

    setUpdatingParticipantCode(participant.code);
    setCloudError(null);
    try {
      await updateParticipantGrantedModules(participant.code, next);
      flashCloudNotice(
        has
          ? `${MODULE_TINY_LABELS[moduleId]} removido de ${participant.code}.`
          : `${MODULE_TINY_LABELS[moduleId]} liberado para ${participant.code}!`
      );
    } catch (err) {
      setCloudError(
        err instanceof Error ? err.message : 'Erro ao atualizar liberação individual.'
      );
    } finally {
      setUpdatingParticipantCode(null);
    }
  };

  const handleDeleteParticipant = async (code: string) => {
    if (!teacherAuthenticated) return;
    setCloudError(null);
    try {
      await deleteParticipantFromCloud(code);
      flashCloudNotice(`Código ${code} removido da lista.`);
    } catch (err) {
      setCloudError(err instanceof Error ? err.message : 'Erro ao remover código.');
    }
  };

  const handleClearEffectiveRecords = async () => {
    if (teacherAuthenticated) {
      setCloudError(null);
      try {
        await deleteAllCloudSessionRecords(cloudRecords.map((r) => r.id));
        onClearRecords();
        flashCloudNotice('Registros da nuvem e deste aparelho foram limpos.');
      } catch (err) {
        setCloudError(
          err instanceof Error ? err.message : 'Erro ao limpar registros na nuvem.'
        );
      }
    } else {
      onClearRecords();
    }
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === savedPin) {
      setUnlocked(true);
      setPinError(null);
      setPinInput('');
    } else {
      setPinError('Código incorreto. Verifique o código de acesso do professor.');
    }
  };

  const handleSaveNewPin = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newPinInput.trim();
    if (cleaned.length < 4) return;
    setSavedPin(cleaned);
    try {
      localStorage.setItem(TEACHER_PIN_KEY, cleaned);
    } catch {
      // ignore storage errors
    }
    setEditingPin(false);
    setNewPinInput('');
    setPinUpdatedMsg(true);
    window.setTimeout(() => setPinUpdatedMsg(false), 3000);
  };

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setAuthNotice(null);
    setDocError(null);
    setCloudError(null);
    setApiActivationUrl(null);
    try {
      const result = await signInWithGoogleWorkspace();
      setUser(result.user);
      setToken(result.accessToken);
      setNeedsAuth(false);
      await fetchDocStatus(result.accessToken);
    } catch {
      setAuthNotice(
        'O login com o Google foi cancelado ou bloqueado. Permita pop-ups e tente novamente.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    await signOutWorkspace();
    setUser(null);
    setToken(null);
    setLinkedDoc(null);
    setNeedsAuth(true);
    setDocSuccess(null);
    setDocError(null);
    setApiActivationUrl(null);
    setCloudParticipants([]);
    setCloudRecords([]);
  };

  const handleLinkExistingDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    const extracted = extractGoogleDocId(linkUrlInput);
    if (!extracted) {
      setDocError('Cole um link válido do Google Docs (ex.: https://docs.google.com/document/d/...).');
      return;
    }
    setIsLoadingDoc(true);
    setDocError(null);
    setApiActivationUrl(null);
    try {
      const verified = await verifyDocById(token, extracted);
      setLinkedDoc(verified);
      setLinkUrlInput('');
      setDocSuccess(`Documento "${verified.name}" vinculado com sucesso!`);
    } catch (err) {
      handleWorkspaceError(err, 'Não foi possível vincular esse documento.');
    } finally {
      setIsLoadingDoc(false);
    }
  };

  const executeConfirmedMutation = async () => {
    if (!pendingMutation || !token) return;
    const action = pendingMutation;
    setPendingMutation(null);
    setIsSyncingDoc(true);
    setDocError(null);
    setApiActivationUrl(null);
    setDocSuccess(null);

    try {
      if (action === 'create') {
        const body = buildFullResearchDocument(customNote, effectiveRecords);
        const created = await createCdeDocument(token, body);
        setLinkedDoc(created);
        setCustomNote('');
        setDocSuccess(`Documento "${CDE_DOC_TITLE}" criado com sucesso no seu Google Docs!`);
      } else if (action === 'append' && linkedDoc) {
        const entry = buildAppendUpdateEntry(customNote, effectiveRecords);
        await appendEntryToCdeDocument(token, linkedDoc.id, entry);
        const updated = { ...linkedDoc, modifiedTime: new Date().toISOString() };
        setLinkedDoc(updated);
        saveLinkedDocLocally(updated);
        setCustomNote('');
        setDocSuccess(`Novo registro acrescentado ao final de "${linkedDoc.name}".`);
      } else if (action === 'replace' && linkedDoc) {
        const fullBody = buildFullResearchDocument(customNote, effectiveRecords);
        await replaceFullCdeDocument(token, linkedDoc.id, fullBody);
        const updated = { ...linkedDoc, modifiedTime: new Date().toISOString() };
        setLinkedDoc(updated);
        saveLinkedDocLocally(updated);
        setCustomNote('');
        setDocSuccess(
          `Documento "${linkedDoc.name}" atualizado com o panorama completo mais recente.`
        );
      }
    } catch (err) {
      handleWorkspaceError(err, 'Erro ao atualizar o documento no Google Docs.');
    } finally {
      setIsSyncingDoc(false);
    }
  };

  const handleDownloadLocalMarkdown = () => {
    const content = buildFullResearchDocument(customNote, effectiveRecords);
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const stamp = new Date().toISOString().slice(0, 10);
    link.download = `desenvolvimento-da-cde-${stamp}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  if (!unlocked) {
    return (
      <section className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-lg bg-[#EBF5FB] text-[#1B4F72] flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Área do Professor e Pesquisador</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Acesso restrito para controlar a turma ao vivo, liberar módulos, exportar planilhas CSV
            e sincronizar o diário da dissertação no Google Docs.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="teacher-pin-input" className="block text-sm font-medium text-slate-700">
              Código de acesso
            </label>
            <input
              id="teacher-pin-input"
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value);
                setPinError(null);
              }}
              placeholder="Digite o código"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-base tracking-widest text-slate-900 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {pinError && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {pinError}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors"
          >
            Desbloquear área do professor
          </button>
        </form>
      </section>
    );
  }

  const previewText = buildFullResearchDocument(customNote, effectiveRecords);

  return (
    <div className="space-y-6">
      {/* Top Teacher Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div role="tablist" aria-label="Seções da área do professor" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'classroom'}
            onClick={() => setActiveTab('classroom')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'classroom'
                ? 'bg-[#1B4F72] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Users className="w-4 h-4 shrink-0" aria-hidden="true" />
            Turma e Liberações ({cloudParticipants.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'data'}
            onClick={() => setActiveTab('data')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'data'
                ? 'bg-[#1B4F72] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Database className="w-4 h-4 shrink-0" aria-hidden="true" />
            Dados da Sessão ({effectiveRecords.length})
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'docs'}
            onClick={() => setActiveTab('docs')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              activeTab === 'docs'
                ? 'bg-[#1B4F72] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            Diário no Google Docs
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            aria-pressed={collectionMode}
            disabled={isSavingSettings}
            onClick={() => void handleSaveSettings(!collectionMode, unlockedModules)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              collectionMode
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            title="Quando ativo, exige código anônimo, controla módulos liberados e exige verificação para pular de nível."
          >
            Modo coleta: {collectionMode ? 'Ativo' : 'Desativado'}
          </button>
          <button
            type="button"
            onClick={() => setEditingPin((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            Alterar código
          </button>
          <button
            type="button"
            onClick={() => setUnlocked(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            Bloquear
          </button>
        </div>
      </div>

      {/* Shared Google Account / Cloud Auth Bar */}
      {!isCheckingAuth && (
        <div
          className={`rounded-xl border px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${
            teacherAuthenticated
              ? 'bg-emerald-50/60 border-emerald-200'
              : 'bg-sky-50/60 border-sky-200'
          }`}
        >
          <div className="flex items-start gap-2.5 text-xs sm:text-sm">
            {teacherAuthenticated ? (
              <Cloud className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
            ) : (
              <CloudOff className="w-4 h-4 text-[#1B4F72] shrink-0 mt-0.5" aria-hidden="true" />
            )}
            <div className="space-y-0.5">
              {teacherAuthenticated ? (
                <p className="text-emerald-950 font-medium">
                  Nuvem conectada como <strong>{user?.email}</strong> — recebendo dados da turma em
                  tempo real.
                </p>
              ) : user && !isAuthorizedTeacher() ? (
                <p className="text-amber-900 font-medium">
                  Conta conectada ({user.email}) não é a conta do professor ({TEACHER_ADMIN_EMAIL}).
                  Saia e entre com a conta autorizada.
                </p>
              ) : (
                <p className="text-slate-700">
                  <strong>Entre com sua conta Google</strong> para ver os celulares conectados,
                  liberar módulos em tempo real e baixar o CSV completo da turma.
                </p>
              )}
              {!cloudConnected && (
                <p className="text-xs text-amber-800">
                  Aviso: sem resposta imediata da nuvem neste aparelho; operando com cache local.
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {needsAuth ? (
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
              >
                {isLoggingIn && <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />}
                Entrar com Google
              </button>
            ) : (
              <button
                type="button"
                onClick={handleGoogleSignOut}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-red-700 hover:bg-red-50 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                Desconectar
              </button>
            )}
          </div>
        </div>
      )}

      {authNotice && (
        <div
          role="alert"
          className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-2.5 text-xs text-amber-900"
        >
          {authNotice}
        </div>
      )}

      {cloudError && (
        <div
          role="alert"
          className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-xs sm:text-sm text-red-800 flex items-start gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{cloudError}</span>
        </div>
      )}

      {cloudNotice && (
        <div
          role="status"
          className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-medium text-emerald-900 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
          <span>{cloudNotice}</span>
        </div>
      )}

      {/* Optional inline PIN update panel */}
      {editingPin && (
        <form
          onSubmit={handleSaveNewPin}
          className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <label htmlFor="new-pin-input" className="text-xs font-medium text-slate-700 shrink-0">
            Novo código (mín. 4 caracteres):
          </label>
          <input
            id="new-pin-input"
            type="password"
            value={newPinInput}
            onChange={(e) => setNewPinInput(e.target.value)}
            placeholder="Novo código"
            className="w-full sm:w-44 rounded-lg border border-slate-300 px-3 py-1.5 font-mono text-sm text-slate-900 focus:outline-none focus:border-[#1B4F72]"
          />
          <button
            type="submit"
            disabled={newPinInput.trim().length < 4}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-45 whitespace-nowrap"
          >
            Salvar código
          </button>
        </form>
      )}

      {pinUpdatedMsg && (
        <p className="text-xs font-medium text-emerald-700">
          Código de acesso do professor atualizado neste dispositivo.
        </p>
      )}

      {/* TAB 1: Live Classroom Control & Module Release */}
      {activeTab === 'classroom' && (
        <div className="space-y-6">
          {/* Global Module Release */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-slate-900">
                Módulos liberados para toda a turma
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Quando o <strong>Modo Coleta</strong> está ativo, os celulares dos estudantes só
                abrem os módulos marcados abaixo (ou os que você liberar individualmente na lista).
                Também ativa a progressão verificada entre os Níveis 1, 2 e 3.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {ALL_MODULE_IDS.map((modId) => {
                const isOpen = unlockedModules.includes(modId);
                return (
                  <button
                    key={modId}
                    type="button"
                    aria-pressed={isOpen}
                    disabled={isSavingSettings}
                    onClick={() => handleToggleGlobalModule(modId)}
                    className={`px-4 py-3 rounded-xl border text-left transition-colors ${
                      isOpen
                        ? 'bg-[#1B4F72] border-[#1B4F72] text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:border-[#2874A6]'
                    }`}
                  >
                    <p className="text-sm font-semibold">{MODULE_SHORT_LABELS[modId]}</p>
                    <p className={`text-xs mt-1 ${isOpen ? 'text-sky-100' : 'text-slate-500'}`}>
                      {isOpen ? 'Liberado para a turma' : 'Bloqueado'}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Live Connected Anonymous Codes */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Códigos conectados ({cloudParticipants.length})
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Use apenas códigos anônimos (ex.: <span className="font-mono">8A-01</span>,{' '}
                  <span className="font-mono">TESTE-01</span>) — sem nome completo do estudante.
                </p>
              </div>
            </div>

            {!teacherAuthenticated ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 text-sm text-slate-600">
                Entre com sua conta Google acima para visualizar os códigos conectados em tempo real
                e liberar módulos individualmente.
              </div>
            ) : cloudParticipants.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-6 text-center space-y-1">
                <p className="text-sm font-semibold text-slate-700">
                  Nenhum código conectado ainda
                </p>
                <p className="text-xs text-slate-500">
                  Abra a CDE no seu celular, digite um código de teste (ex.:{' '}
                  <span className="font-mono">TESTE-01</span>) e toque em{' '}
                  <strong>Conectar</strong>. Ele aparecerá aqui na hora.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 text-xs">
                      <th className="py-2.5 pr-4 font-semibold">Código</th>
                      <th className="py-2.5 px-3 font-semibold">Último acesso</th>
                      <th className="py-2.5 px-3 font-semibold">Progresso</th>
                      <th className="py-2.5 px-3 font-semibold">Liberação individual</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {cloudParticipants.map((p) => {
                      const busy = updatingParticipantCode === p.code;
                      return (
                        <tr key={p.code} className="hover:bg-slate-50/70">
                          <td className="py-3 pr-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                            {p.code}
                          </td>
                          <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                            {formatRelativeTime(p.lastSeenAt)}
                          </td>
                          <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                            <span className="font-mono">{p.completedExerciseIds.length}/32</span>{' '}
                            <span className="text-xs text-slate-400">
                              · N1: {p.level1CompletedModules.length}/4 · N3:{" "}
                              {p.level3UnlockedModules.length}/4
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <div className="flex flex-wrap gap-1.5">
                              {ALL_MODULE_IDS.map((modId) => {
                                const granted = p.grantedModules.includes(modId);
                                const globalOpen = unlockedModules.includes(modId);
                                return (
                                  <button
                                    key={modId}
                                    type="button"
                                    disabled={busy}
                                    onClick={() => void handleToggleStudentModule(p, modId)}
                                    title={
                                      globalOpen
                                        ? `${MODULE_SHORT_LABELS[modId]} já está liberado para toda a turma`
                                        : granted
                                          ? `Remover liberação individual de ${MODULE_SHORT_LABELS[modId]}`
                                          : `Liberar ${MODULE_SHORT_LABELS[modId]} só para ${p.code}`
                                    }
                                    className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                                      granted
                                        ? 'bg-emerald-600 border-emerald-600 text-white'
                                        : globalOpen
                                          ? 'bg-sky-50 border-sky-200 text-[#1B4F72]'
                                          : 'bg-white border-slate-200 text-slate-500 hover:border-[#2874A6]'
                                    }`}
                                  >
                                    {MODULE_TINY_LABELS[modId]}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                          <td className="py-3 pl-3 text-right">
                            <button
                              type="button"
                              onClick={() => void handleDeleteParticipant(p.code)}
                              className="inline-flex items-center p-1.5 text-slate-400 hover:text-red-700 rounded hover:bg-red-50"
                              aria-label={`Remover código ${p.code}`}
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Session Data & CSV */}
      {activeTab === 'data' && (
        <div className="space-y-3">
          <p className="text-xs text-slate-500 px-1">
            {teacherAuthenticated
              ? 'Exibindo os registros sincronizados na nuvem de todos os aparelhos conectados.'
              : 'Exibindo apenas os registros locais deste aparelho. Entre com Google para ver a turma toda.'}
          </p>
          <SessionDataView
            records={effectiveRecords}
            onClearRecords={() => void handleClearEffectiveRecords()}
          />
        </div>
      )}

      {/* TAB 3: Google Docs Research Diary ("Desenvolvimento da CDE") */}
      {activeTab === 'docs' && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
          <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="max-w-2xl">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Documento “{CDE_DOC_TITLE}”
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                Gera e atualiza automaticamente o diário técnico-pedagógico da plataforma (fundamentação
                teórica, arquitetura de esvanecimento, inventário completo das tarefas e histórico de
                decisões) direto no seu Google Docs para apoiar a escrita da dissertação.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDownloadLocalMarkdown}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
              Baixar cópia (.md)
            </button>
          </div>

          {isCheckingAuth && (
            <div className="py-10 flex items-center justify-center gap-2.5 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Verificando conexão com sua conta Google...
            </div>
          )}

          {!isCheckingAuth && needsAuth && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 flex flex-col items-start gap-4 max-w-xl">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  Conectar ao Google Docs e Google Drive
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ao entrar com sua conta Google acima, você também poderá criar e atualizar o
                  documento <strong className="text-slate-900">“{CDE_DOC_TITLE}”</strong> diretamente
                  no seu Drive.
                </p>
              </div>
              <button
                type="button"
                disabled={isLoggingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-3 px-4 py-2.5 rounded-lg bg-white border border-slate-300 shadow-xs hover:bg-slate-50 text-sm font-medium text-slate-800 disabled:opacity-50 transition-colors"
              >
                <span>{isLoggingIn ? 'Conectando...' : 'Entrar com Google'}</span>
              </button>
            </div>
          )}

          {!isCheckingAuth && !needsAuth && user && (
            <div className="space-y-5">
              <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-slate-700">
                  Conectado como{' '}
                  <strong className="font-semibold text-slate-900">
                    {user.displayName || user.email}
                  </strong>
                  {user.email && user.displayName && (
                    <span className="text-slate-500"> ({user.email})</span>
                  )}
                </div>
                <button
                  type="button"
                  disabled={isLoadingDoc}
                  onClick={() => token && void fetchDocStatus(token)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${isLoadingDoc ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  Atualizar status
                </button>
              </div>

              {isLoadingDoc ? (
                <div className="rounded-xl border border-slate-200 p-5 flex items-center gap-3 text-sm text-slate-600">
                  <Loader2 className="w-4 h-4 animate-spin text-[#1B4F72]" aria-hidden="true" />
                  Procurando “{CDE_DOC_TITLE}” no seu Google Drive...
                </div>
              ) : linkedDoc ? (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-emerald-950 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      Documento localizado: {linkedDoc.name}
                    </p>
                    {linkedDoc.modifiedTime && (
                      <p className="text-xs text-slate-600">
                        Última modificação:{' '}
                        {new Date(linkedDoc.modifiedTime).toLocaleString('pt-BR')}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={linkedDoc.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white border border-emerald-300 text-emerald-900 hover:bg-emerald-100 transition-colors whitespace-nowrap"
                    >
                      Abrir no Google Docs
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        saveLinkedDocLocally(null);
                        setLinkedDoc(null);
                        setDocSuccess(null);
                      }}
                      className="px-3 py-2 text-xs font-medium rounded-lg border border-emerald-200 bg-white/80 text-slate-600 hover:text-slate-900 hover:bg-white transition-colors whitespace-nowrap"
                    >
                      Trocar documento
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-3.5">
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-slate-900">
                      Nenhum documento “{CDE_DOC_TITLE}” vinculado neste navegador ainda
                    </p>
                    <p className="text-xs text-slate-600 leading-relaxed">
                      Clique em <strong>Criar documento “{CDE_DOC_TITLE}”</strong> abaixo para gerar
                      um novo arquivo no Google Docs, ou cole o link de um documento já criado:
                    </p>
                  </div>
                  <form onSubmit={handleLinkExistingDoc} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={linkUrlInput}
                      onChange={(e) => setLinkUrlInput(e.target.value)}
                      placeholder="Já criou antes? Cole o link do Google Docs aqui"
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1B4F72]"
                    />
                    <button
                      type="submit"
                      disabled={!linkUrlInput.trim() || isLoadingDoc}
                      className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-100 disabled:opacity-45 whitespace-nowrap"
                    >
                      Vincular link
                    </button>
                  </form>
                </div>
              )}

              <div className="space-y-2">
                <label
                  htmlFor="researcher-note-input"
                  className="block text-sm font-medium text-slate-700"
                >
                  Anotação opcional para esta etapa da dissertação
                </label>
                <textarea
                  id="researcher-note-input"
                  rows={3}
                  value={customNote}
                  onChange={(e) => setCustomNote(e.target.value)}
                  placeholder="Ex: Ativamos o banco de dados na nuvem e a liberação de módulos pela Área do Professor; testando com meu celular como aluno."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
                />
              </div>

              {pendingMutation && (
                <div
                  role="alertdialog"
                  aria-labelledby="confirm-docs-title"
                  className="rounded-xl border border-[#2874A6] bg-[#F8FBFE] p-5 space-y-3 animate-step"
                >
                  <p id="confirm-docs-title" className="text-sm font-bold text-slate-900">
                    {pendingMutation === 'create'
                      ? `Criar o documento "${CDE_DOC_TITLE}" no seu Google Drive?`
                      : pendingMutation === 'append'
                        ? `Acrescentar um novo registro datado ao final de "${CDE_DOC_TITLE}"?`
                        : `Substituir o conteúdo de "${CDE_DOC_TITLE}" pelo panorama completo atualizado?`}
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void executeConfirmedMutation()}
                      className="px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360]"
                    >
                      Confirmar envio
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingMutation(null)}
                      className="px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              )}

              {docError && (
                <div
                  role="alert"
                  className="rounded-lg bg-red-50 border border-red-200 px-4 py-3.5 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-2">
                    <p>{docError}</p>
                    {apiActivationUrl && (
                      <a
                        href={apiActivationUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360]"
                      >
                        Ativar no Google Cloud
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {docSuccess && (
                <div
                  role="status"
                  className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs sm:text-sm text-emerald-900 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{docSuccess}</span>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3">
                {!linkedDoc ? (
                  <button
                    type="button"
                    disabled={isSyncingDoc || isLoadingDoc}
                    onClick={() => setPendingMutation('create')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-50"
                  >
                    {isSyncingDoc && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
                    Criar documento “{CDE_DOC_TITLE}”
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSyncingDoc || isLoadingDoc}
                      onClick={() => setPendingMutation('append')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-50"
                    >
                      Acrescentar atualização de hoje
                    </button>
                    <button
                      type="button"
                      disabled={isSyncingDoc || isLoadingDoc}
                      onClick={() => setPendingMutation('replace')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Atualizar documento completo
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#1B4F72]"
                >
                  {showPreview ? 'Ocultar prévia do texto' : 'Ver prévia do texto'}
                </button>
              </div>

              {showPreview && (
                <pre className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs font-mono text-slate-800 whitespace-pre-wrap max-h-96 overflow-y-auto leading-relaxed">
                  {previewText}
                </pre>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}

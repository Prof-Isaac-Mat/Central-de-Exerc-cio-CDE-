import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  ExternalLink,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import type { SessionRecord } from '../types';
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
  buildAppendUpdateEntry,
  buildFullResearchDocument,
} from '../data/cdeResearchDoc';

const TEACHER_PIN_KEY = 'central-exercicios-pin-v1';
const DEFAULT_PIN = '2026';

interface TeacherWorkspaceProps {
  records: SessionRecord[];
  onClearRecords: () => void;
  collectionMode: boolean;
  onToggleCollectionMode: () => void;
}

type TeacherTab = 'data' | 'docs';
type PendingMutation = 'create' | 'append' | 'replace' | null;

function loadTeacherPin(): string {
  try {
    return localStorage.getItem(TEACHER_PIN_KEY) || DEFAULT_PIN;
  } catch {
    return DEFAULT_PIN;
  }
}

export function TeacherWorkspace({
  records,
  onClearRecords,
  collectionMode,
  onToggleCollectionMode,
}: TeacherWorkspaceProps) {
  const [savedPin, setSavedPin] = useState<string>(() => loadTeacherPin());
  const [unlocked, setUnlocked] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<TeacherTab>('data');

  // PIN change controls
  const [editingPin, setEditingPin] = useState(false);
  const [newPinInput, setNewPinInput] = useState('');
  const [pinUpdatedMsg, setPinUpdatedMsg] = useState(false);

  // Google Workspace Auth & Docs state (strictly real Workspace state — no fake data)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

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
        const body = buildFullResearchDocument(customNote, records);
        const created = await createCdeDocument(token, body);
        setLinkedDoc(created);
        setCustomNote('');
        setDocSuccess(`Documento "${CDE_DOC_TITLE}" criado com sucesso no seu Google Docs!`);
      } else if (action === 'append' && linkedDoc) {
        const entry = buildAppendUpdateEntry(customNote, records);
        await appendEntryToCdeDocument(token, linkedDoc.id, entry);
        const updated = { ...linkedDoc, modifiedTime: new Date().toISOString() };
        setLinkedDoc(updated);
        saveLinkedDocLocally(updated);
        setCustomNote('');
        setDocSuccess(`Novo registro acrescentado ao final de "${linkedDoc.name}".`);
      } else if (action === 'replace' && linkedDoc) {
        const fullBody = buildFullResearchDocument(customNote, records);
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
    const content = buildFullResearchDocument(customNote, records);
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

  // Locked Teacher Gate (keeps 8th-grade students away from research logs & settings)
  if (!unlocked) {
    return (
      <section className="max-w-md mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <div className="w-10 h-10 rounded-lg bg-[#EBF5FB] text-[#1B4F72] flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Área do Professor e Pesquisador</h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Acesso restrito para consultar dados das sessões, exportar planilhas CSV e sincronizar o
            diário da dissertação no Google Docs.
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

  const previewText = buildFullResearchDocument(customNote, records);

  return (
    <div className="space-y-6">
      {/* Top Teacher Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div role="tablist" aria-label="Seções da área do professor" className="flex flex-wrap gap-2">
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
            Dados da Sessão ({records.length})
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
            onClick={onToggleCollectionMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap ${
              collectionMode
                ? 'bg-amber-50 border-amber-300 text-amber-900 hover:bg-amber-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
            title="Quando ativo, oculta a entrada livre do Nível 1 para preservar apenas os 3 exemplos-âncora durante a coleta em sala."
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

      {/* TAB 1: Session Data & CSV */}
      {activeTab === 'data' && (
        <SessionDataView records={records} onClearRecords={onClearRecords} />
      )}

      {/* TAB 2: Google Docs Research Diary ("Desenvolvimento da CDE") */}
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

          {/* Auth Loading */}
          {isCheckingAuth && (
            <div className="py-10 flex items-center justify-center gap-2.5 text-sm text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              Verificando conexão com sua conta Google...
            </div>
          )}

          {/* Signed-Out Connect Screen (Official-style Sign in with Google button) */}
          {!isCheckingAuth && needsAuth && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-6 sm:p-8 flex flex-col items-start gap-4 max-w-xl">
              <div className="space-y-1.5">
                <h3 className="text-base font-bold text-slate-900">
                  Conectar ao Google Docs e Google Drive
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Ao entrar com sua conta Google, você poderá criar e atualizar o documento{' '}
                  <strong className="text-slate-900">“{CDE_DOC_TITLE}”</strong> diretamente no seu
                  Drive sempre que concluirmos uma nova etapa de desenvolvimento.
                </p>
              </div>

              {authNotice && (
                <div
                  role="alert"
                  className="w-full rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900"
                >
                  {authNotice}
                </div>
              )}

              <button
                type="button"
                disabled={isLoggingIn}
                onClick={handleGoogleSignIn}
                className="inline-flex items-center gap-3 px-4 py-2.5 rounded-lg bg-white border border-slate-300 shadow-xs hover:bg-slate-50 text-sm font-medium text-slate-800 disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
              >
                <svg
                  className="w-5 h-5 shrink-0"
                  viewBox="0 0 48 48"
                  aria-hidden="true"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{isLoggingIn ? 'Conectando...' : 'Entrar com Google'}</span>
              </button>
            </div>
          )}

          {/* Signed-In Workspace Controls */}
          {!isCheckingAuth && !needsAuth && user && (
            <div className="space-y-5">
              {/* Connected Account Bar */}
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
                <div className="flex items-center gap-2">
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
                  <button
                    type="button"
                    onClick={handleGoogleSignOut}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-red-700 hover:bg-red-50"
                  >
                    <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                    Desconectar
                  </button>
                </div>
              </div>

              {/* Document Status */}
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

              {/* Custom Note Input */}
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
                  placeholder="Ex: Testei a Questão 4 visual com um colega professor; decidimos manter a divisão começando por monômio e avançando para o método da chave."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
                />
              </div>

              {/* Explicit Confirmation Dialog before any Google Docs mutation */}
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
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pendingMutation === 'create'
                      ? 'Um novo Google Docs será criado na sua conta com o registro estruturado da fundamentação, módulos, fading, diagnóstico de desvios e tarefas.'
                      : pendingMutation === 'append'
                        ? 'O texto anterior do documento será preservado intacto e o resumo desta atualização será inserido ao final.'
                        : 'Atenção: esta ação reescreve o corpo do documento com a fotografia completa atual da CDE (substituindo edições manuais anteriores no arquivo).'}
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
                      <div className="flex flex-wrap items-center gap-2.5 pt-0.5">
                        <a
                          href={apiActivationUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap"
                        >
                          Ativar no Google Cloud
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                        <span className="text-xs text-red-700">
                          Após clicar em “Ativar”, aguarde alguns segundos e tente novamente.
                        </span>
                      </div>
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

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                {!linkedDoc ? (
                  <button
                    type="button"
                    disabled={isSyncingDoc || isLoadingDoc}
                    onClick={() => setPendingMutation('create')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-50 transition-colors"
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
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-50 transition-colors"
                    >
                      {isSyncingDoc && (
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                      )}
                      Acrescentar atualização de hoje
                    </button>
                    <button
                      type="button"
                      disabled={isSyncingDoc || isLoadingDoc}
                      onClick={() => setPendingMutation('replace')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:opacity-50 transition-colors"
                    >
                      Atualizar documento completo
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShowPreview((v) => !v)}
                  className="px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-600 hover:text-[#1B4F72] transition-colors"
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

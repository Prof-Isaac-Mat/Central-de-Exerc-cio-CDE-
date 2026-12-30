import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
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
import { TeacherWorkspace } from './components/TeacherWorkspace';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';

const STORAGE_KEY = 'central-exercicios-polinomios-v3';
const PARTICIPANT_KEY = 'central-exercicios-participante-v1';
const PROGRESS_KEY = 'central-exercicios-progresso-v1';
const COLLECTION_MODE_KEY = 'central-exercicios-modo-coleta-v1';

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
    shortLabel: 'Nível 1 · Andaime Completo',
    subtitle: 'Exemplos-âncora e decisões conceituais passo a passo',
  },
  {
    id: 'level-2',
    shortLabel: 'Nível 2 · Andaime Parcial',
    subtitle: 'Caderno + dicas progressivas, figuras e checkpoints',
  },
  {
    id: 'level-3',
    shortLabel: 'Nível 3 · Resolução Autônoma',
    subtitle: 'Esvanecimento completo (sem dicas)',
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

export default function App() {
  const [activeView, setActiveView] = useState<ViewId>('home');
  const [fadingLevel, setFadingLevel] = useState<FadingLevel>('level-1');
  const [records, setRecords] = useState<SessionRecord[]>(() => loadRecords());
  const [participantCode, setParticipantCode] = useState<string>(() => loadParticipantCode());
  const [progressMap, setProgressMap] = useState<Record<string, string[]>>(() =>
    loadProgressMap()
  );
  const [collectionMode, setCollectionMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(COLLECTION_MODE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [codeWarning, setCodeWarning] = useState(false);

  const progressBucketKey = participantCode.trim() || '__anon__';
  const currentCompletedIds = useMemo(
    () => progressMap[progressBucketKey] || [],
    [progressMap, progressBucketKey]
  );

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
      localStorage.setItem(COLLECTION_MODE_KEY, String(collectionMode));
    } catch {
      // Ignore storage errors gracefully
    }
  }, [collectionMode]);

  const handleMarkCompleted = (exerciseId: string) => {
    setProgressMap((prev) => {
      const existing = prev[progressBucketKey] || [];
      if (existing.includes(exerciseId)) return prev;
      return {
        ...prev,
        [progressBucketKey]: [...existing, exerciseId],
      };
    });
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
  };

  const handleAppendContingencyEvent = (id: string, event: string) => {
    setRecords((prev) =>
      prev.map((rec) => {
        if (rec.id !== id) return rec;
        const existing = rec.contingencyEvents || [];
        if (existing.includes(event)) return rec;
        return {
          ...rec,
          contingencyEvents: [...existing, event],
        };
      })
    );
  };

  const handleClearRecords = () => {
    setRecords([]);
  };

  const openModule = (moduleId: PolyModuleId, level: FadingLevel = 'level-1') => {
    if (collectionMode && !participantCode.trim()) {
      setCodeWarning(true);
      setActiveView('home');
      window.setTimeout(() => {
        document.getElementById('participant-code-input')?.focus();
      }, 40);
      return;
    }
    setCodeWarning(false);
    setActiveView(moduleId);
    setFadingLevel(level);
  };

  const activeModuleMeta = MODULES.find((m) => m.id === activeView);
  const activeModuleL2Ids = useMemo(() => {
    if (!activeModuleMeta) return [];
    return POLYNOMIAL_EXERCISES.filter(
      (e) => e.module === activeModuleMeta.id && e.level === 'level-2'
    ).map((e) => e.id);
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

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Módulos de polinômios"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {MODULES.map((mod) => {
              const isActive = activeView === mod.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => openModule(mod.id, fadingLevel)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                    isActive
                      ? 'border-[#1B4F72] text-[#1B4F72]'
                      : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {mod.navLabel}
                </button>
              );
            })}
          </nav>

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
        {activeView === 'home' && (
          <div className="space-y-8">
            {/* Hero + PWA Install */}
            <section className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold text-[#1B4F72]">
                  Operações com Polinômios · 8º ano do Ensino Fundamental
                </p>
                <h1 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight text-balance">
                  Aprenda polinômios com apoio gradual até a autonomia
                </h1>
                <p className="mt-3 text-base text-slate-600 leading-relaxed">
                  Cada módulo acompanha seu raciocínio em três níveis progressivos: primeiro com
                  andaime conceitual passo a passo, depois com dicas, figuras e checkpoints no
                  caderno e, por fim, resolução autônoma sem apoios.
                </p>
              </div>
              <div className="shrink-0">
                <PWAInstallButton />
              </div>
            </section>

            {/* Anonymous Participant Code Strip */}
            <section
              aria-label="Identificação anônima do participante"
              className="bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <UserCheck className="w-5 h-5 text-[#1B4F72] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <label
                    htmlFor="participant-code-input"
                    className="text-sm font-semibold text-slate-900 block"
                  >
                    Código anônimo do estudante
                  </label>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {collectionMode
                      ? 'Modo coleta ativo: informe o código fornecido pelo professor antes de iniciar os módulos (evita misturar progressos no mesmo aparelho).'
                      : 'Use apenas o código fornecido pelo professor (ex.: 8A-01). Seu progresso salvo fica associado a este código.'}
                  </p>
                  {codeWarning && (
                    <p role="alert" className="text-xs font-semibold text-amber-800 mt-1">
                      Informe seu código de participante para começar a atividade.
                    </p>
                  )}
                </div>
              </div>
              <input
                id="participant-code-input"
                type="text"
                maxLength={24}
                value={participantCode}
                onChange={(e) => {
                  setParticipantCode(e.target.value.toUpperCase());
                  if (e.target.value.trim()) setCodeWarning(false);
                }}
                placeholder="Ex: 8A-01"
                className={`w-full sm:w-44 rounded-lg border px-3.5 py-2 font-mono text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100 ${
                  codeWarning ? 'border-amber-500 bg-amber-50/40' : 'border-slate-300 bg-slate-50'
                }`}
              />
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

                return (
                  <div
                    key={mod.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7 hover:border-[#2874A6] transition-colors flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-4 text-xs text-slate-500">
                        <span>{mod.scope}</span>
                        <span className="font-mono tabular-nums">
                          {doneCount > 0
                            ? `${doneCount}/${modExercises.length} concluídas`
                            : `0${index + 1}`}
                        </span>
                      </div>

                      <h2 className="mt-3 text-xl font-bold text-slate-900">{mod.title}</h2>

                      <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                        {mod.description}
                      </p>
                    </div>

                    <div className="mt-6 pt-4 border-t border-slate-100 space-y-4">
                      <p className="font-mono text-sm text-[#1B4F72] truncate">{mod.notation}</p>

                      <div className="grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => openModule(mod.id, 'level-1')}
                          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
                        >
                          <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
                          Nível 1 · Andaime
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
                {MODULES.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    onClick={() => openModule(mod.id, fadingLevel)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                      activeView === mod.id
                        ? 'bg-white text-[#1B4F72] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {mod.navLabel}
                  </button>
                ))}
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
                      Trilha de esvanecimento progressivo dos apoios
                    </p>
                  </div>

                  <div
                    role="tablist"
                    aria-label="Níveis de esvanecimento do apoio"
                    className="grid grid-cols-1 sm:grid-cols-3 gap-2.5"
                  >
                    {FADING_LEVELS.map((lvl) => {
                      const active = fadingLevel === lvl.id;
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
                          onClick={() => setFadingLevel(lvl.id)}
                          className={`text-left px-4 py-3 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                            active
                              ? 'bg-[#1B4F72] border-[#1B4F72] text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-white hover:border-[#2874A6]'
                          }`}
                        >
                          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
                            <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                            <span>{lvl.shortLabel}</span>
                          </div>
                          <p
                            className={`mt-1 text-xs leading-snug ${
                              active ? 'text-sky-100' : 'text-slate-500'
                            }`}
                          >
                            {lvl.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  {fadingLevel === 'level-2' && recommendsLevel3 && (
                    <div className="pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-[#154360] bg-[#F8FBFE] border border-[#2874A6]/25 rounded-lg px-3.5 py-2.5">
                      <span>
                        Critério pedagógico atingido: você já concluiu{' '}
                        <strong className="font-mono">{activeModuleL2Done}/{activeModuleL2Ids.length}</strong>{' '}
                        questões do Nível 2. Recomendamos avançar para o Nível 3 (a navegação segue livre).
                      </span>
                      <button
                        type="button"
                        onClick={() => setFadingLevel('level-3')}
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
                    onAdvanceToLevel2={() => setFadingLevel('level-2')}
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
                      fadingLevel === 'level-2' ? () => setFadingLevel('level-3') : undefined
                    }
                    onReturnToLevel2={
                      fadingLevel === 'level-3' ? () => setFadingLevel('level-2') : undefined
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
                onToggleCollectionMode={() => setCollectionMode((v) => !v)}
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

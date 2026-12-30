import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  CornerUpLeft,
  Lightbulb,
  Shapes,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type {
  AffectiveRating,
  ErrorCategory,
  ErrorDiagnosis,
  PolyModuleId,
  SessionRecord,
} from '../types';
import { getExercisesForModuleAndLevel } from '../data/polynomialExercises';
import {
  arePolynomialsEquivalent,
  diagnosePolynomialError,
} from '../utils/polyEngine';
import { NotebookTokenLine } from './MathDisplay';
import { GeometryDiagram } from './GeometryDiagram';
import { MathKeypad } from './MathKeypad';
import { FeedbackBar } from './FeedbackBar';
import { ReflectionPromptBox } from './ReflectionPromptBox';
import { getLevelThreeReflectionPrompt } from '../data/reflectionPrompts';

interface LevelPracticeStageProps {
  module: PolyModuleId;
  moduleLabel: string;
  level: 'level-2' | 'level-3';
  participantCode: string;
  completedIds: string[];
  onMarkCompleted: (exerciseId: string) => void;
  onRecordCompleted: (
    payload: Omit<SessionRecord, 'id' | 'timestamp' | 'affectiveRating' | 'studentNote'>
  ) => string;
  onUpdateAffective: (
    id: string,
    rating: Exclude<AffectiveRating, null>,
    note?: string
  ) => void;
  onUpdateReflection?: (id: string, question: string, explanation: string) => void;
  onAppendContingencyEvent?: (id: string, event: string) => void;
  onAdvanceToLevel3?: () => void;
  onReturnToLevel2?: () => void;
}

export function LevelPracticeStage({
  module,
  moduleLabel,
  level,
  participantCode,
  completedIds,
  onMarkCompleted,
  onRecordCompleted,
  onUpdateAffective,
  onUpdateReflection,
  onAppendContingencyEvent,
  onAdvanceToLevel3,
  onReturnToLevel2,
}: LevelPracticeStageProps) {
  const exercises = useMemo(
    () => getExercisesForModuleAndLevel(module, level),
    [module, level]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);

  // Per-exercise state
  const [answerInput, setAnswerInput] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [consecutiveErrors, setConsecutiveErrors] = useState(0);
  const [errorCategories, setErrorCategories] = useState<ErrorCategory[]>([]);
  const [wrongInputs, setWrongInputs] = useState<string[]>([]);
  const [contingencyEvents, setContingencyEvents] = useState<string[]>([]);
  const [diagnosis, setDiagnosis] = useState<ErrorDiagnosis | null>(null);
  const [solved, setSolved] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [affectiveRating, setAffectiveRating] = useState<AffectiveRating>(null);
  const [studentNote, setStudentNote] = useState('');
  const [studentExplanation, setStudentExplanation] = useState('');

  // Level 2 progressive hints & mandatory checkpoint state
  const [hintOpen, setHintOpen] = useState(false);
  const [hintStage, setHintStage] = useState(0);
  const [maxHintsViewed, setMaxHintsViewed] = useState(0);
  const [passedCheckpoints, setPassedCheckpoints] = useState<number[]>([]);
  const [checkpointInput, setCheckpointInput] = useState('');
  const [checkpointError, setCheckpointError] = useState<string | null>(null);

  const startedAtRef = useRef<number>(Date.now());
  const answerInputRef = useRef<HTMLInputElement>(null);
  const promptRef = useRef<HTMLParagraphElement>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const flushedRef = useRef(false);
  const latestAttemptRef = useRef({
    exerciseTitle: '',
    inputSummary: '',
    resultSummary: '',
    attempts: 0,
    errorCategories: [] as ErrorCategory[],
    wrongInputs: [] as string[],
    contingencyEvents: [] as string[],
    hintsViewed: 0,
    checkpointsPassed: 0,
    solved: false,
  });

  const exercise = exercises[selectedIndex] || exercises[0];
  const isLevel2 = level === 'level-2';

  useEffect(() => {
    if (!exercise) return;
    latestAttemptRef.current = {
      exerciseTitle: exercise.title,
      inputSummary: exercise.diagnosisContext.polyB
        ? `${exercise.diagnosisContext.polyA} | ${exercise.diagnosisContext.polyB}`
        : exercise.diagnosisContext.polyA || exercise.title,
      resultSummary: exercise.displayAnswer,
      attempts,
      errorCategories,
      wrongInputs,
      contingencyEvents,
      hintsViewed: maxHintsViewed,
      checkpointsPassed: passedCheckpoints.length,
      solved,
    };
  }, [
    exercise,
    attempts,
    errorCategories,
    wrongInputs,
    contingencyEvents,
    maxHintsViewed,
    passedCheckpoints.length,
    solved,
  ]);

  const flushUnsolvedAttempt = (extraEvent?: string) => {
    const snap = latestAttemptRef.current;
    if (flushedRef.current || snap.solved) return;
    if (snap.attempts === 0 && snap.hintsViewed === 0 && !extraEvent) return;
    flushedRef.current = true;
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    );
    const events = extraEvent
      ? Array.from(new Set([...snap.contingencyEvents, extraEvent]))
      : snap.contingencyEvents;
    onRecordCompleted({
      participantCode,
      module,
      moduleLabel,
      fadingLevel: level,
      activityTitle: snap.exerciseTitle,
      inputSummary: snap.inputSummary,
      resultSummary: snap.resultSummary,
      attempts: snap.attempts,
      errorCategories: snap.errorCategories,
      wrongInputs: snap.wrongInputs,
      contingencyEvents: events,
      hintsViewed: snap.hintsViewed,
      checkpointsPassed: snap.checkpointsPassed,
      conceptualRevisions: 0,
      durationSeconds,
      outcome: 'nao_concluido',
    });
  };

  useEffect(() => {
    return () => {
      flushUnsolvedAttempt();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetExerciseState = () => {
    setAnswerInput('');
    setAttempts(0);
    setConsecutiveErrors(0);
    setErrorCategories([]);
    setWrongInputs([]);
    setContingencyEvents([]);
    setDiagnosis(null);
    setSolved(false);
    setShowReview(false);
    setRecordId(null);
    setAffectiveRating(null);
    setStudentNote('');
    setStudentExplanation('');
    setHintOpen(false);
    setHintStage(0);
    setMaxHintsViewed(0);
    setPassedCheckpoints([]);
    setCheckpointInput('');
    setCheckpointError(null);
    setLiveAnnouncement('');
    flushedRef.current = false;
    startedAtRef.current = Date.now();
  };

  useEffect(() => {
    setSelectedIndex(0);
    resetExerciseState();
  }, [module, level]);

  const handleSelectExercise = (idx: number) => {
    if (idx === selectedIndex) return;
    flushUnsolvedAttempt();
    setSelectedIndex(idx);
    resetExerciseState();
    window.setTimeout(() => promptRef.current?.focus(), 60);
  };

  const handleInsertToken = (token: string) => {
    setAnswerInput((prev) => prev + token);
    answerInputRef.current?.focus();
  };

  const handleBackspace = () => {
    setAnswerInput((prev) => (prev.length > 0 ? prev.slice(0, -1) : prev));
    answerInputRef.current?.focus();
  };

  const handleCheckAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exercise || solved) return;
    if (!answerInput.trim()) return;

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (arePolynomialsEquivalent(answerInput, exercise.expectedPolynomial)) {
      setDiagnosis(null);
      setConsecutiveErrors(0);
      setSolved(true);
      setHintOpen(false);
      flushedRef.current = true;
      onMarkCompleted(exercise.id);

      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      const events =
        isLevel2 && nextAttempts === 1 && maxHintsViewed === 0 && onAdvanceToLevel3
          ? Array.from(new Set([...contingencyEvents, 'oferta_avanco_n3']))
          : contingencyEvents;
      const id = onRecordCompleted({
        participantCode,
        module,
        moduleLabel,
        fadingLevel: level,
        activityTitle: exercise.title,
        inputSummary: exercise.diagnosisContext.polyB
          ? `${exercise.diagnosisContext.polyA} | ${exercise.diagnosisContext.polyB}`
          : exercise.diagnosisContext.polyA || exercise.title,
        resultSummary: exercise.displayAnswer,
        attempts: nextAttempts,
        errorCategories,
        wrongInputs,
        contingencyEvents: events,
        hintsViewed: maxHintsViewed,
        checkpointsPassed: passedCheckpoints.length,
        conceptualRevisions: 0,
        durationSeconds,
        outcome: 'resolvido',
      });
      setContingencyEvents(events);
      setRecordId(id);
      setLiveAnnouncement(`Resposta correta! ${exercise.displayAnswer}.`);
    } else {
      const diag = diagnosePolynomialError(
        answerInput,
        exercise.expectedPolynomial,
        exercise.diagnosisContext
      );
      const trimmedWrong = answerInput.trim();
      const nextConsecutive = consecutiveErrors + 1;
      setDiagnosis(diag);
      setLiveAnnouncement(`${diag.title}. ${diag.cognitiveMessage}`);
      setConsecutiveErrors(nextConsecutive);
      setWrongInputs((prev) => [...prev, trimmedWrong]);
      setErrorCategories((prev) =>
        prev.includes(diag.category) ? prev : [...prev, diag.category]
      );
      if (!isLevel2 && nextConsecutive >= 2 && onReturnToLevel2) {
        setContingencyEvents((prev) =>
          prev.includes('oferta_retorno_n2') ? prev : [...prev, 'oferta_retorno_n2']
        );
      }
    }
  };

  const handleOpenHints = () => {
    if (!isLevel2 || !exercise || exercise.hints.length === 0) return;
    setHintOpen(true);
    setMaxHintsViewed((prev) => Math.max(prev, hintStage + 1));
  };

  const handleBackToProblem = () => {
    setHintOpen(false);
    window.setTimeout(() => answerInputRef.current?.focus(), 60);
  };

  const handleCheckCheckpoint = (selectedOption?: string) => {
    const step = exercise?.hints[hintStage];
    if (!step?.check) return;

    const rawVal = selectedOption !== undefined ? selectedOption : checkpointInput.trim();
    if (!rawVal) {
      setCheckpointError('Responda a verificação antes de avançar.');
      return;
    }

    const isCorrect =
      step.check.type === 'number'
        ? Math.abs(parseFloat(rawVal.replace(',', '.')) - Number(step.check.answer)) < 1e-4
        : rawVal === String(step.check.answer);

    if (isCorrect) {
      setCheckpointError(null);
      setPassedCheckpoints((prev) =>
        prev.includes(hintStage) ? prev : [...prev, hintStage]
      );
    } else {
      setCheckpointError(
        'Ainda não confere — revise a linha do caderno acima com atenção aos sinais e tente de novo.'
      );
    }
  };

  const handleNextHintStage = () => {
    if (!exercise) return;
    const next = hintStage + 1;
    if (next < exercise.hints.length) {
      setHintStage(next);
      setMaxHintsViewed((prev) => Math.max(prev, next + 1));
      setCheckpointInput('');
      setCheckpointError(null);
    }
  };

  const handleRate = (val: Exclude<AffectiveRating, null>, note?: string) => {
    setAffectiveRating(val);
    setStudentNote(note || '');
    if (recordId) {
      onUpdateAffective(recordId, val, note);
    }
  };

  if (!exercise) return null;

  const activeHint = isLevel2 ? exercise.hints[hintStage] : undefined;
  const requiresCheckpoint = Boolean(activeHint?.check);
  const checkpointCompleted = passedCheckpoints.includes(hintStage);
  const hasNextExercise = selectedIndex + 1 < exercises.length;

  // Contingent scaffolding triggers (Yelland & Masters, 2007)
  const showContingentReturn = !isLevel2 && !solved && consecutiveErrors >= 2 && Boolean(onReturnToLevel2);
  const showContingentAdvance =
    isLevel2 && solved && attempts === 1 && maxHintsViewed === 0 && Boolean(onAdvanceToLevel3);

  return (
    <div className="space-y-6">
      {/* Exercise switcher with persisted completion markers */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {exercises.map((ex, idx) => {
            const isCurrent = idx === selectedIndex;
            const isDone = completedIds.includes(ex.id);
            return (
              <button
                key={ex.id}
                type="button"
                onClick={() => handleSelectExercise(idx)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                  isCurrent
                    ? 'bg-[#1B4F72] border-[#1B4F72] text-white'
                    : isDone
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  ex.diagram && (
                    <Shapes className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
                  )
                )}
                {isLevel2 ? `Questão ${idx + 1}` : `Desafio ${idx + 1}`}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-slate-500">
          {isLevel2
            ? 'Andaime Parcial · Dicas progressivas sem entregar a resposta final'
            : 'Resolução Autônoma · Esvanecimento completo (sem dicas)'}
        </p>
      </div>

      {/* Main Problem Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-6">
        <p role="status" aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </p>

        {/* Header & Problem Statement */}
        <div className="space-y-4 pb-5 border-b border-slate-200">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span className="font-semibold text-[#1B4F72]">{exercise.title}</span>
              <span>{exercise.skillFocus}</span>
            </div>

            <p
              ref={promptRef}
              tabIndex={-1}
              className="text-lg sm:text-xl text-slate-950 font-medium leading-relaxed pt-1 focus:outline-none"
            >
              <NotebookTokenLine tokens={exercise.promptTokens} />
            </p>
          </div>

          {exercise.diagram && (
            <GeometryDiagram
              diagram={exercise.diagram}
              fadingLevel={level}
              hintOpen={hintOpen}
              hintStage={hintStage}
              solved={solved}
            />
          )}
        </div>

        {/* Answer Form */}
        <form onSubmit={handleCheckAnswer} className="space-y-4">
          <div className="space-y-2">
            <label
              htmlFor="poly-practice-answer"
              className="block text-sm font-medium text-slate-700"
            >
              Resolva no caderno e registre sua expressão final:
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                ref={answerInputRef}
                id="poly-practice-answer"
                type="text"
                disabled={solved}
                value={answerInput}
                onChange={(e) => setAnswerInput(e.target.value)}
                placeholder={exercise.answerPlaceholder}
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-base text-slate-950 placeholder:text-slate-400 disabled:bg-slate-50 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
              />
              <button
                type="submit"
                disabled={solved || !answerInput.trim()}
                className="px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
              >
                Verificar resposta
              </button>
            </div>
          </div>

          {!solved && (
            <MathKeypad onInsert={handleInsertToken} onBackspace={handleBackspace} />
          )}
        </form>

        {/* Level 2 Support Trigger OR Level 3 Fading Notice */}
        {!solved && isLevel2 && exercise.hints.length > 0 && !hintOpen && (
          <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleOpenHints}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-[#2874A6]/40 bg-[#F8FBFE] text-[#154360] hover:bg-[#EBF5FB] transition-colors whitespace-nowrap"
            >
              <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
              Preciso de uma Dica ({hintStage + 1}/{exercise.hints.length})
            </button>
            <span className="text-xs text-slate-500">
              As dicas ajudam a destravar o passo no caderno sem mostrar o resultado pronto.
            </span>
          </div>
        )}

        {!solved && !isLevel2 && (
          <div className="rounded-lg bg-slate-50 border border-slate-200 px-4 py-3 flex items-start gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#1B4F72] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              <strong className="font-semibold text-slate-800">Modo Autônomo (Nível 3):</strong> as
              dicas foram retiradas para você consolidar sua independência no caderno. Se ocorrer
              algum desvio de rota, o sistema sinalizará o ponto para revisão.
            </p>
          </div>
        )}

        {/* Scaffolding Cognitivo + Afetivo: Diagnostic Route-Deviation Feedback */}
        {diagnosis && !solved && (
          <div
            role="status"
            className="rounded-xl border border-amber-300 bg-amber-50/80 p-4 sm:p-5 space-y-3 animate-step"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-amber-950">{diagnosis.title}</p>
                <p className="text-sm text-amber-950 leading-relaxed">
                  {diagnosis.cognitiveMessage}
                </p>
                <p className="text-xs text-amber-900/90 pt-1 leading-relaxed">
                  {diagnosis.affectiveMessage}
                </p>
              </div>
            </div>

            {/* Contingent Return Bridge (Level 3 → Level 2 after >= 2 consecutive errors) */}
            {showContingentReturn && onReturnToLevel2 && (
              <div className="pt-3 border-t border-amber-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs font-medium text-amber-950 leading-relaxed">
                  Notei {consecutiveErrors} tentativas seguidas com desvio neste desafio. Quer
                  revisar esse passo com dicas graduais no Nível 2 e depois voltar?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    flushUnsolvedAttempt('aceitou_retorno_n2');
                    onReturnToLevel2();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-white border border-amber-400 text-amber-950 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Revisar no Nível 2
                </button>
              </div>
            )}
          </div>
        )}

        {/* Level 2 Progressive Hints Drawer */}
        {hintOpen && isLevel2 && activeHint && !solved && (
          <div className="rounded-xl border border-[#2874A6]/35 bg-[#F8FBFE] p-5 space-y-4 animate-step">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-[#1B4F72] uppercase tracking-wider">
                Apoio Gradual · Etapa {hintStage + 1} de {exercise.hints.length}
              </p>
              <button
                type="button"
                onClick={handleBackToProblem}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
              >
                <CornerUpLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Já sei! Voltar ao problema
              </button>
            </div>

            <p className="text-sm font-semibold text-slate-900">{activeHint.question}</p>

            <div className="notebook-sheet rounded-lg border border-slate-200 p-4 space-y-2 font-mono text-sm sm:text-base text-slate-900">
              {activeHint.notebookLines.map((line, idx) => (
                <div key={idx} className="notebook-line leading-8">
                  <NotebookTokenLine tokens={line.tokens} />
                </div>
              ))}
            </div>

            {activeHint.note && (
              <p className="text-xs text-slate-600 leading-relaxed">{activeHint.note}</p>
            )}

            {requiresCheckpoint && activeHint.check && (
              <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-3">
                <p className="text-xs sm:text-sm font-semibold text-slate-800">
                  {activeHint.check.prompt}
                </p>

                {activeHint.check.type === 'select' && activeHint.check.options ? (
                  <div className="flex flex-wrap gap-2">
                    {activeHint.check.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={checkpointCompleted}
                        onClick={() => handleCheckCheckpoint(opt)}
                        className={`px-3.5 py-2 text-sm font-mono font-semibold rounded-lg border transition-colors ${
                          checkpointCompleted && opt === String(activeHint.check?.answer)
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                            : 'bg-slate-50 border-slate-200 text-slate-800 hover:border-[#2874A6]'
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      disabled={checkpointCompleted}
                      value={checkpointInput}
                      onChange={(e) => setCheckpointInput(e.target.value)}
                      placeholder={activeHint.check.placeholder || 'Digite o número'}
                      className="w-36 rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:outline-none focus:border-[#1B4F72]"
                    />
                    <button
                      type="button"
                      disabled={checkpointCompleted}
                      onClick={() => handleCheckCheckpoint()}
                      className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-45"
                    >
                      Confirmar passo
                    </button>
                  </div>
                )}

                {checkpointError && (
                  <p className="text-xs text-amber-800 font-medium">{checkpointError}</p>
                )}

                {checkpointCompleted && (
                  <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    Passo intermediário confirmado! Agora você pode avançar ou voltar ao problema.
                  </p>
                )}
              </div>
            )}

            {hintStage + 1 < exercise.hints.length && (
              <div className="flex justify-end">
                <button
                  type="button"
                  disabled={requiresCheckpoint && !checkpointCompleted}
                  onClick={handleNextHintStage}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  Próxima dica
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Success Panel */}
        {solved && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 space-y-4 animate-step">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-bold text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" aria-hidden="true" />
                  Resposta correta!
                </p>
                <p className="font-mono text-lg font-semibold text-slate-950">
                  {exercise.displayAnswer}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowReview((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  {showReview ? 'Ocultar resolução' : 'Ver resolução no caderno'}
                </button>

                {hasNextExercise ? (
                  <button
                    type="button"
                    onClick={() => handleSelectExercise(selectedIndex + 1)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap"
                  >
                    {isLevel2 ? 'Próxima questão' : 'Próximo desafio'}
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                ) : (
                  isLevel2 &&
                  onAdvanceToLevel3 && (
                    <button
                      type="button"
                      onClick={onAdvanceToLevel3}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors whitespace-nowrap"
                    >
                      Avançar para Nível 3 · Autônomo
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Contingent Fading Nudge: solved Level 2 cleanly on 1st attempt with zero hints */}
            {showContingentAdvance && onAdvanceToLevel3 && hasNextExercise && (
              <div className="rounded-lg bg-white border border-[#2874A6]/30 px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <p className="text-xs text-slate-700 flex items-center gap-2 leading-relaxed">
                  <Sparkles className="w-4 h-4 text-[#1B4F72] shrink-0" aria-hidden="true" />
                  <span>
                    Você acertou de primeira e sem dicas! Já demonstra segurança para testar o{' '}
                    <strong className="text-slate-900">Nível 3 (Resolução Autônoma)</strong>.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (recordId && onAppendContingencyEvent) {
                      onAppendContingencyEvent(recordId, 'aceitou_avanco_n3');
                    }
                    onAdvanceToLevel3();
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#EBF5FB] text-[#154360] hover:bg-[#D6EAF8] transition-colors whitespace-nowrap shrink-0"
                >
                  Testar Nível 3
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {showReview && (
              <div className="notebook-sheet rounded-lg border border-slate-200 p-4 space-y-2 font-mono text-sm sm:text-base text-slate-900 animate-step">
                {exercise.reviewLines.map((line, idx) => (
                  <div key={idx} className="notebook-line leading-8">
                    <NotebookTokenLine tokens={line.tokens} />
                  </div>
                ))}
              </div>
            )}

            {!isLevel2 && (() => {
              const reflectionQ = getLevelThreeReflectionPrompt(exercise);
              if (!reflectionQ) return null;
              return (
                <ReflectionPromptBox
                  key={exercise.id}
                  question={reflectionQ}
                  savedValue={studentExplanation}
                  onSave={(explanation) => {
                    setStudentExplanation(explanation);
                    if (recordId && onUpdateReflection) {
                      onUpdateReflection(recordId, reflectionQ, explanation);
                    }
                  }}
                />
              );
            })()}

            <FeedbackBar
              rating={affectiveRating}
              studentNote={studentNote}
              onRate={handleRate}
            />
          </div>
        )}
      </section>
    </div>
  );
}

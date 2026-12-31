import { useRef, useState } from 'react';
import { AlertCircle, ArrowLeft, CheckCircle2, LockOpen, ShieldCheck } from 'lucide-react';
import type { PolyModuleId, SessionRecord } from '../types';
import { LEVEL_THREE_GATE_CHALLENGES } from '../data/levelThreeGate';
import { arePolynomialsEquivalent } from '../utils/polyEngine';
import { MathKeypad } from './MathKeypad';
import { NotebookTokenLine } from './MathDisplay';

interface LevelThreeGateCardProps {
  module: PolyModuleId;
  moduleLabel: string;
  participantCode: string;
  onUnlockLevel3: () => void;
  onGoToLevel2: () => void;
  onGoToLevel1: () => void;
  onRecordCompleted: (
    payload: Omit<SessionRecord, 'id' | 'timestamp' | 'affectiveRating' | 'studentNote'>
  ) => string;
}

export function LevelThreeGateCard({
  module,
  moduleLabel,
  participantCode,
  onUnlockLevel3,
  onGoToLevel2,
  onGoToLevel1,
  onRecordCompleted,
}: LevelThreeGateCardProps) {
  const challenge = LEVEL_THREE_GATE_CHALLENGES[module];
  const [answer, setAnswer] = useState('');
  const [justification, setJustification] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [passed, setPassed] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [wrongInputs, setWrongInputs] = useState<string[]>([]);
  const startedAtRef = useRef(Date.now());

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedAnswer = answer.trim();
    const trimmedJustification = justification.trim();

    if (!trimmedAnswer) {
      setErrorMsg('Digite sua expressão final antes de verificar.');
      return;
    }
    if (trimmedJustification.length < 8) {
      setErrorMsg('Escreva uma frase curta (pelo menos 8 caracteres) explicando o seu raciocínio.');
      return;
    }

    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);
    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));

    const isCorrect = arePolynomialsEquivalent(trimmedAnswer, challenge.expectedPolynomial);

    if (isCorrect) {
      setPassed(true);
      setErrorMsg(null);
      onRecordCompleted({
        participantCode,
        module,
        moduleLabel,
        fadingLevel: 'level-3',
        activityTitle: 'Verificação Rápida (Avanço ao N3)',
        inputSummary: trimmedAnswer,
        resultSummary: challenge.displayAnswer,
        attempts: nextAttempts,
        errorCategories: [],
        hintsViewed: 0,
        checkpointsPassed: 1,
        conceptualRevisions: Math.max(0, nextAttempts - 1),
        durationSeconds,
        reflectionQuestion: challenge.justificationPrompt,
        studentExplanation: trimmedJustification,
        outcome: 'resolvido',
        wrongInputs: wrongInputs.length > 0 ? wrongInputs : undefined,
        contingencyEvents: ['pulou_para_n3_via_verificacao'],
      });
      window.setTimeout(() => {
        onUnlockLevel3();
      }, 900);
    } else {
      const nextWrong = [...wrongInputs, trimmedAnswer].slice(0, 10);
      setWrongInputs(nextWrong);
      setErrorMsg(challenge.retryHint);
      onRecordCompleted({
        participantCode,
        module,
        moduleLabel,
        fadingLevel: 'level-3',
        activityTitle: 'Verificação Rápida (Avanço ao N3)',
        inputSummary: trimmedAnswer,
        resultSummary: challenge.displayAnswer,
        attempts: nextAttempts,
        errorCategories: [],
        hintsViewed: 0,
        checkpointsPassed: 0,
        conceptualRevisions: nextAttempts,
        durationSeconds,
        reflectionQuestion: challenge.justificationPrompt,
        studentExplanation: trimmedJustification,
        outcome: 'nao_concluido',
        wrongInputs: nextWrong,
        contingencyEvents: ['falhou_verificacao_n3'],
      });
    }
  };

  return (
    <section
      aria-labelledby="l3-gate-title"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-7 space-y-5 max-w-2xl mx-auto"
    >
      <div className="space-y-1.5">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B4F72] uppercase tracking-wider">
          <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
          Acho que já sei · Liberação do Nível 3
        </p>
        <h2 id="l3-gate-title" className="text-xl font-bold text-slate-900">
          {challenge.title}
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          Para pular direto para o <strong>Nível 3 (Desafio Solo)</strong> antes de concluir 75% do
          Nível 2, resolva esta verificação rápida sem dicas e explique brevemente o porquê.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-4">
        <NotebookTokenLine tokens={challenge.promptTokens} />
      </div>

      {passed ? (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-2.5 text-sm text-emerald-900"
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-bold">Muito bem! Nível 3 liberado.</p>
            <p className="text-xs text-emerald-800 mt-0.5">
              Abrindo os desafios autônomos para você...
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="l3-gate-input" className="block text-sm font-medium text-slate-700">
              Sua expressão final
            </label>
            <input
              id="l3-gate-input"
              type="text"
              value={answer}
              onChange={(e) => {
                setAnswer(e.target.value);
                setErrorMsg(null);
              }}
              placeholder={challenge.placeholder}
              className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-mono text-base text-slate-950 placeholder:text-slate-400 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
            />
            <MathKeypad
              onInsert={(token) => {
                setAnswer((prev) => prev + token);
                setErrorMsg(null);
              }}
              onBackspace={() => setAnswer((prev) => prev.slice(0, -1))}
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="l3-gate-justification"
              className="block text-sm font-medium text-slate-700"
            >
              {challenge.justificationPrompt}
            </label>
            <textarea
              id="l3-gate-justification"
              rows={2}
              maxLength={280}
              value={justification}
              onChange={(e) => {
                setJustification(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Escreva em 1 frase o seu raciocínio..."
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs sm:text-sm text-amber-900 flex items-start gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1B4F72] text-white hover:bg-[#154360] transition-colors"
            >
              <LockOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
              Verificar e liberar Nível 3
            </button>
            <button
              type="button"
              onClick={onGoToLevel2}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Ir para o Nível 2
            </button>
            <button
              type="button"
              onClick={onGoToLevel1}
              className="px-3 py-2.5 text-xs font-medium text-slate-500 hover:text-[#1B4F72]"
            >
              Revisar no Nível 1
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

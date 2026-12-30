import { useState } from 'react';
import { CheckCircle2, MessageSquareText } from 'lucide-react';

interface ReflectionPromptBoxProps {
  question: string;
  savedValue: string;
  onSave: (explanation: string) => void;
}

export function ReflectionPromptBox({
  question,
  savedValue,
  onSave,
}: ReflectionPromptBoxProps) {
  const [draft, setDraft] = useState(savedValue);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSave = () => {
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSave(cleaned);
    setSavedNotice(true);
  };

  return (
    <div className="rounded-lg bg-white border border-slate-200 p-4 space-y-2.5">
      <div className="flex items-start gap-2">
        <MessageSquareText
          className="w-4 h-4 text-[#1B4F72] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="text-xs font-semibold text-[#1B4F72]">
            Explique com suas palavras (opcional · 1 ou 2 frases)
          </p>
          <p className="text-xs sm:text-sm font-medium text-slate-900 leading-snug">
            {question}
          </p>
        </div>
      </div>

      <textarea
        rows={2}
        maxLength={320}
        value={draft}
        onChange={(e) => {
          setDraft(e.target.value);
          setSavedNotice(false);
        }}
        placeholder="Escreva brevemente como você pensou..."
        aria-label={question}
        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          disabled={!draft.trim()}
          onClick={handleSave}
          className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#EBF5FB] text-[#154360] border border-[#2874A6]/30 hover:bg-[#D6EAF8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
        >
          Salvar explicação
        </button>

        {savedNotice && (
          <span
            role="status"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            Explicação registrada
          </span>
        )}
      </div>
    </div>
  );
}

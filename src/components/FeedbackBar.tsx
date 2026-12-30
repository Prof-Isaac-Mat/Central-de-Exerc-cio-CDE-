import { useState } from 'react';
import { Check, CheckCircle2, Compass, HelpCircle } from 'lucide-react';
import type { AffectiveRating } from '../types';

interface FeedbackBarProps {
  rating: AffectiveRating;
  studentNote?: string;
  onRate: (value: Exclude<AffectiveRating, null>, note?: string) => void;
}

export function FeedbackBar({ rating, studentNote = '', onRate }: FeedbackBarProps) {
  const [noteInput, setNoteInput] = useState(studentNote);
  const [noteSaved, setNoteSaved] = useState(false);

  const handleSelect = (value: Exclude<AffectiveRating, null>) => {
    setNoteSaved(false);
    onRate(value, noteInput.trim() || undefined);
  };

  const handleSaveNote = () => {
    if (!rating) return;
    onRate(rating, noteInput.trim());
    setNoteSaved(true);
  };

  return (
    <div className="mt-6 pt-5 border-t border-slate-200 animate-step">
      <div className="space-y-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">
            Como você se sente para resolver outro exercício parecido?
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            Autoavaliação de autonomia — ajuda o professor a acompanhar seu avanço.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleSelect('autonomo')}
            aria-pressed={rating === 'autonomo'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
              rating === 'autonomo'
                ? 'bg-emerald-50 border-emerald-500 text-emerald-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            Consigo fazer sozinho(a)
          </button>

          <button
            type="button"
            onClick={() => handleSelect('praticar')}
            aria-pressed={rating === 'praticar'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
              rating === 'praticar'
                ? 'bg-[#EBF5FB] border-[#2874A6] text-[#154360]'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" aria-hidden="true" />
            Preciso praticar mais
          </button>

          <button
            type="button"
            onClick={() => handleSelect('dificuldade')}
            aria-pressed={rating === 'dificuldade'}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
              rating === 'dificuldade'
                ? 'bg-amber-50 border-amber-500 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300'
            }`}
          >
            <HelpCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            Senti dificuldade
          </button>
        </div>
      </div>

      {rating === 'autonomo' && (
        <p className="mt-3 text-xs text-emerald-700 flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          Ótimo avanço! Quando se sentir pronto(a), experimente avançar para o próximo nível de
          autonomia.
        </p>
      )}

      {(rating === 'praticar' || rating === 'dificuldade') && (
        <div className="mt-4 space-y-2">
          <label
            htmlFor="student-reflection-input"
            className="block text-xs font-medium text-slate-600"
          >
            Em qual parte você achou mais difícil? (opcional — fica registrado para o professor)
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="student-reflection-input"
              type="text"
              value={noteInput}
              onChange={(e) => {
                setNoteInput(e.target.value);
                setNoteSaved(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSaveNote();
              }}
              placeholder="Ex: Fiquei em dúvida na troca de sinais do segundo parêntese"
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1B4F72] focus:ring-2 focus:ring-sky-100"
            />
            <button
              type="button"
              onClick={handleSaveNote}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
            >
              {noteSaved ? 'Anotação salva' : 'Salvar anotação'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

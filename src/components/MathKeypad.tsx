import { Delete } from 'lucide-react';

interface MathKeypadProps {
  onInsert: (token: string) => void;
  onBackspace: () => void;
  variableHint?: string;
}

const SYMBOL_KEYS = ['x', 'a', 'y', '²', '³', '⁴', '+', '−', '(', ')'];

export function MathKeypad({ onInsert, onBackspace, variableHint }: MathKeypadProps) {
  return (
    <div
      aria-label="Teclado algébrico auxiliar"
      className="flex flex-wrap items-center gap-1.5 pt-1"
    >
      {SYMBOL_KEYS.map((key) => {
        const isHighlighted = variableHint && key === variableHint;
        return (
          <button
            key={key}
            type="button"
            onClick={() => onInsert(key === '−' ? ' - ' : key === '+' ? ' + ' : key)}
            className={`min-w-[2.4rem] h-10 px-2.5 text-sm font-mono font-semibold rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
              isHighlighted
                ? 'bg-[#EBF5FB] border-[#2874A6] text-[#154360]'
                : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100 hover:border-slate-300'
            }`}
          >
            {key}
          </button>
        );
      })}
      <button
        type="button"
        onClick={onBackspace}
        aria-label="Apagar último caractere"
        className="inline-flex items-center justify-center gap-1 h-10 px-3 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
      >
        <Delete className="w-4 h-4" aria-hidden="true" />
        Apagar
      </button>
    </div>
  );
}

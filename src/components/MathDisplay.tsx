import React from 'react';
import type { LongDivisionTrace, NotebookToken, PolyTerm, TermFamilyGroup } from '../types';
import { formatNum } from '../utils/polyEngine';

interface VerticalFractionProps {
  numerator: React.ReactNode;
  denominator: React.ReactNode;
  size?: 'md' | 'lg';
}

export function VerticalFraction({
  numerator,
  denominator,
  size = 'md',
}: VerticalFractionProps) {
  const sizeClass = size === 'lg' ? 'text-xl font-semibold' : 'text-base sm:text-lg';
  return (
    <span
      className={`inline-flex flex-col items-center align-middle font-mono tabular-nums ${sizeClass}`}
    >
      <span className="px-1.5 leading-snug">{numerator}</span>
      <span className="w-full border-t-2 border-current my-0.5" aria-hidden="true" />
      <span className="px-1.5 leading-snug">{denominator}</span>
    </span>
  );
}

interface PolyExpressionProps {
  terms: PolyTerm[];
  className?: string;
}

export function PolyExpression({ terms, className = '' }: PolyExpressionProps) {
  const nonZero = terms.filter((t) => Math.abs(t.coeff) >= 1e-9);

  if (nonZero.length === 0) {
    return <span className={`font-mono tabular-nums ${className}`}>0</span>;
  }

  return (
    <span className={`font-mono tabular-nums ${className}`}>
      {nonZero.map((term, idx) => {
        const abs = Math.abs(term.coeff);
        const sign = idx === 0 ? (term.coeff < 0 ? '−' : '') : term.coeff < 0 ? ' − ' : ' + ';
        const showCoeff = !(term.variable && term.exp > 0 && Math.abs(abs - 1) < 1e-9);

        return (
          <React.Fragment key={`${term.variable}-${term.exp}-${idx}`}>
            {sign}
            {showCoeff && formatNum(abs)}
            {term.variable && term.exp > 0 && (
              <>
                {term.variable}
                {term.exp > 1 && <sup>{term.exp}</sup>}
              </>
            )}
          </React.Fragment>
        );
      })}
    </span>
  );
}

/** Accessible shape + tint markers so term families never depend on color alone. */
const FAMILY_VISUALS = [
  { symbol: '●', box: 'bg-[#EBF5FB] border-[#99C2DE] text-[#154360]' },
  { symbol: '▲', box: 'bg-emerald-50 border-emerald-200 text-emerald-900' },
  { symbol: '■', box: 'bg-amber-50 border-amber-200 text-amber-900' },
  { symbol: '◆', box: 'bg-slate-100 border-slate-300 text-slate-800' },
];

export function FamilyGroupGrid({
  families,
  showSum = false,
}: {
  families: TermFamilyGroup[];
  showSum?: boolean;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {families.map((family, idx) => {
        const style = FAMILY_VISUALS[idx % FAMILY_VISUALS.length];
        return (
          <div
            key={family.familyKey}
            className={`rounded-lg border px-3.5 py-2.5 ${style.box}`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden="true">{style.symbol}</span>
                {family.label}
              </span>
              <span className="opacity-75 tabular-nums">
                {family.terms.length} {family.terms.length === 1 ? 'termo' : 'termos'}
              </span>
            </div>
            <div className="mt-1.5 font-mono text-sm sm:text-base font-medium">
              <PolyExpression terms={family.terms} />
              {showSum && (
                <span className="ml-2 font-semibold">
                  = {family.sumTerm ? <PolyExpression terms={[family.sumTerm]} /> : '0 (anula)'}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function NotebookTokenLine({ tokens }: { tokens: NotebookToken[] }) {
  return (
    <>
      {tokens.map((tok, i) => {
        if (tok.type === 'text') {
          return (
            <span key={i} className={tok.bold ? 'font-bold text-slate-950' : ''}>
              {tok.value}
            </span>
          );
        }
        if (tok.type === 'sup') {
          return (
            <span key={i} className="font-mono">
              {tok.base}
              <sup>{tok.exp}</sup>
            </span>
          );
        }
        return (
          <span key={i} className="mx-1 inline-block align-middle">
            <VerticalFraction numerator={tok.num} denominator={tok.den} />
          </span>
        );
      })}
    </>
  );
}

interface LongDivisionBracketProps {
  trace: LongDivisionTrace;
  revealQuotient?: boolean;
}

export function LongDivisionBracket({
  trace,
  revealQuotient = true,
}: LongDivisionBracketProps) {
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto pb-2">
        <div className="inline-grid grid-cols-[minmax(12rem,auto)_auto] gap-x-6 font-mono text-base sm:text-lg tabular-nums">
          <div className="pt-1 text-slate-900">
            <PolyExpression terms={trace.dividendTerms} />
          </div>
          <div className="border-l-2 border-slate-800 pl-4 row-span-1">
            <div className="border-b-2 border-slate-800 pb-1.5 text-slate-900">
              <PolyExpression terms={trace.divisorTerms} />
            </div>
            <div className="pt-1.5 font-semibold text-emerald-700">
              {revealQuotient ? (
                <PolyExpression terms={trace.quotientTerms} />
              ) : (
                <span className="text-slate-400">Q(x) = ?</span>
              )}
            </div>
          </div>

          {revealQuotient &&
            trace.iterations.map((iter, idx) => (
              <React.Fragment key={idx}>
                <div className="mt-2">
                  <div className="text-red-700">
                    − (<PolyExpression terms={iter.subtractTerms} />)
                  </div>
                  <div className="border-t border-slate-400 my-1.5" />
                  <div className="text-slate-900 font-medium">
                    <PolyExpression terms={iter.remainderTerms} />
                  </div>
                </div>
                <div aria-hidden="true" />
              </React.Fragment>
            ))}
        </div>
      </div>

      {revealQuotient && trace.iterations.length > 0 && (
        <p className="text-xs text-slate-500 leading-relaxed pt-3 border-t border-slate-200">
          O produto de cada termo do quociente pelo divisor volta com sinal invertido (subtração)
          para eliminar o termo de maior grau.
        </p>
      )}
    </div>
  );
}

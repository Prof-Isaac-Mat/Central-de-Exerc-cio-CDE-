import { useMemo, useState } from 'react';
import { CheckCircle2, Compass, Download, HelpCircle, Trash2 } from 'lucide-react';
import type { FadingLevel, PolyModuleId, SessionRecord } from '../types';
import { ERROR_CATEGORY_LABELS } from '../utils/polyEngine';

interface SessionDataViewProps {
  records: SessionRecord[];
  onClearRecords: () => void;
}

type FilterModule = 'all' | PolyModuleId;

const MODULE_FILTER_OPTIONS: { value: FilterModule; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'like-terms', label: 'Semelhantes' },
  { value: 'add-sub', label: 'Soma/Sub' },
  { value: 'multiply', label: 'Multiplicação' },
  { value: 'division', label: 'Divisão' },
];

function fadingLabel(level: FadingLevel): string {
  switch (level) {
    case 'level-1':
      return 'Nível 1 · Completo';
    case 'level-2':
      return 'Nível 2 · Parcial';
    case 'level-3':
      return 'Nível 3 · Autônomo';
  }
}

function affectiveLabel(rating: SessionRecord['affectiveRating']): string {
  switch (rating) {
    case 'autonomo':
      return 'Consigo fazer sozinho(a)';
    case 'praticar':
      return 'Preciso praticar mais';
    case 'dificuldade':
      return 'Senti dificuldade';
    default:
      return 'Sem avaliação';
  }
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function SessionDataView({ records, onClearRecords }: SessionDataViewProps) {
  const [filterModule, setFilterModule] = useState<FilterModule>('all');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    if (filterModule === 'all') return records;
    return records.filter((r) => r.module === filterModule);
  }, [records, filterModule]);

  const stats = useMemo(() => {
    const total = records.length;
    const autonomousLevel = records.filter((r) => r.fadingLevel === 'level-3').length;
    const totalDiagnoses = records.reduce((acc, r) => acc + r.errorCategories.length, 0);
    const confident = records.filter((r) => r.affectiveRating === 'autonomo').length;
    return { total, autonomousLevel, totalDiagnoses, confident };
  }, [records]);

  const handleExportCsv = () => {
    const headers = [
      'Código do Participante',
      'Data/Hora',
      'Módulo',
      'Nível de Esvanecimento (Fading)',
      'Atividade',
      'Desfecho',
      'Expressão / Entrada',
      'Resultado Esperado',
      'Tentativas',
      'Respostas Incorretas Digitadas',
      'Desvios Diagnosticados',
      'Transições Contingentes',
      'Etapas de Dica Abertas',
      'Checkpoints Concluídos',
      'Revisões Conceituais (Nível 1)',
      'Etapas Certas de 1ª (Nível 1)',
      'Tempo (s)',
      'Autoavaliação Afetiva',
      'Anotação do Estudante',
      'Pergunta Reflexiva',
      'Explicação do Estudante',
    ];

    const rows = filtered.map((r) => [
      r.participantCode || 'Sem código',
      new Date(r.timestamp).toLocaleString('pt-BR'),
      r.moduleLabel,
      fadingLabel(r.fadingLevel),
      r.activityTitle,
      r.outcome === 'nao_concluido' ? 'Não concluído (saiu/trocou)' : 'Resolvido',
      r.inputSummary,
      r.resultSummary,
      String(r.attempts),
      r.wrongInputs && r.wrongInputs.length > 0 ? r.wrongInputs.join(' | ') : '',
      r.errorCategories.length > 0
        ? r.errorCategories.map((c) => ERROR_CATEGORY_LABELS[c]).join(' | ')
        : 'Sem desvios',
      r.contingencyEvents && r.contingencyEvents.length > 0
        ? r.contingencyEvents.join(' | ')
        : '',
      String(r.hintsViewed),
      String(r.checkpointsPassed),
      String(r.conceptualRevisions),
      r.firstTrySteps !== undefined ? String(r.firstTrySteps) : '',
      String(r.durationSeconds),
      affectiveLabel(r.affectiveRating),
      r.studentNote || '',
      r.reflectionQuestion || '',
      r.studentExplanation || '',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvCell(cell)).join(';'))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.download = `central-exercicios-pesquisa-${dateStamp}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & actions */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
            Dados da Sessão
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl leading-relaxed">
            Registros de percurso nos três níveis de esvanecimento (tentativas, desvios algébricos
            diagnosticados, dicas, checkpoints, tempo e autoavaliação) prontos para exportação em
            CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {records.length > 0 && !confirmClear && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              Limpar registros
            </button>
          )}

          {confirmClear && (
            <div className="inline-flex items-center gap-2 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5">
              <span className="text-xs font-medium text-red-800">Apagar registros locais?</span>
              <button
                type="button"
                onClick={() => {
                  onClearRecords();
                  setConfirmClear(false);
                }}
                className="px-2.5 py-1 text-xs font-semibold text-white bg-red-600 rounded-md hover:bg-red-700 whitespace-nowrap"
              >
                Confirmar
              </button>
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap"
              >
                Cancelar
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1B4F72] rounded-lg hover:bg-[#154360] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            Exportar CSV
          </button>
        </div>
      </div>

      {/* Summary metrics strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Registros totais</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-slate-900 tabular-nums">
            {stats.total}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Nível 3 (Autônomo)</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-[#1B4F72] tabular-nums">
            {stats.autonomousLevel}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Desvios diagnosticados</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-amber-700 tabular-nums">
            {stats.totalDiagnoses}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium text-slate-500">Autonomia relatada</p>
          <p className="mt-1.5 text-2xl font-mono font-semibold text-emerald-700 tabular-nums">
            {stats.confident}
          </p>
        </div>
      </div>

      {/* Filter bar + Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {MODULE_FILTER_OPTIONS.map((opt) => {
              const active = filterModule === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFilterModule(opt.value)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4F72] ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-500 tabular-nums">
            {filtered.length} {filtered.length === 1 ? 'registro exibido' : 'registros exibidos'}
          </p>
        </div>

        {filtered.length === 0 ? (
          <div className="py-16 px-6 text-center max-w-md mx-auto">
            <p className="text-base font-medium text-slate-700">Nenhum registro encontrado</p>
            <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
              Conclua atividades em qualquer um dos três níveis de esvanecimento para visualizar os
              dados de aprendizagem e exportar para planilha.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 whitespace-nowrap">Participante / Hora</th>
                  <th className="py-3 px-4 whitespace-nowrap">Módulo e Esvanecimento</th>
                  <th className="py-3 px-4 whitespace-nowrap">Expressão / Resultado</th>
                  <th className="py-3 px-4 whitespace-nowrap">Percurso e Desvios</th>
                  <th className="py-3 px-4 whitespace-nowrap">Autoavaliação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((rec) => (
                  <tr key={rec.id} className="hover:bg-slate-50/60 align-top">
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                      <p className="font-semibold text-slate-900">
                        {rec.participantCode || 'Sem código'}
                      </p>
                      <p className="text-slate-500 mt-0.5">
                        {new Date(rec.timestamp).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{rec.moduleLabel}</p>
                      <p className="text-xs text-[#1B4F72] font-medium mt-0.5">
                        {fadingLabel(rec.fadingLevel)}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{rec.activityTitle}</p>
                    </td>
                    <td className="py-3.5 px-4 max-w-xs break-words">
                      <p className="font-mono text-xs text-slate-700">{rec.inputSummary}</p>
                      <p className="font-mono text-xs sm:text-sm font-medium text-slate-950 mt-0.5">
                        → {rec.resultSummary}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 tabular-nums space-y-1">
                      <p className="whitespace-nowrap">
                        {rec.outcome === 'nao_concluido' && (
                          <span className="font-semibold text-amber-800 mr-1.5">
                            [Não concluído]
                          </span>
                        )}
                        {rec.attempts} {rec.attempts === 1 ? 'tentativa' : 'tentativas'} ·{' '}
                        {rec.durationSeconds}s
                      </p>
                      {rec.fadingLevel === 'level-1' ? (
                        <p className="text-slate-500">
                          Revisões: {rec.conceptualRevisions} · Dicas exibidas: {rec.hintsViewed}
                          {rec.firstTrySteps !== undefined
                            ? ` · De 1ª: ${rec.firstTrySteps}`
                            : ''}
                        </p>
                      ) : (
                        <p className="text-slate-500 whitespace-nowrap">
                          Dicas: {rec.hintsViewed} · Checkpoints: {rec.checkpointsPassed}
                        </p>
                      )}
                      {rec.errorCategories.length > 0 && (
                        <p className="text-amber-800 font-medium leading-snug">
                          {rec.errorCategories.map((c) => ERROR_CATEGORY_LABELS[c]).join(' · ')}
                        </p>
                      )}
                      {rec.wrongInputs && rec.wrongInputs.length > 0 && (
                        <p className="font-mono text-[11px] text-slate-500 break-words">
                          Entradas erradas: {rec.wrongInputs.join(' | ')}
                        </p>
                      )}
                      {rec.contingencyEvents && rec.contingencyEvents.length > 0 && (
                        <p className="text-[11px] text-[#1B4F72] font-medium">
                          Contingência: {rec.contingencyEvents.join(' · ')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {rec.affectiveRating === 'autonomo' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Faz sozinho(a)
                        </span>
                      )}
                      {rec.affectiveRating === 'praticar' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B4F72] whitespace-nowrap">
                          <Compass className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Praticar mais
                        </span>
                      )}
                      {rec.affectiveRating === 'dificuldade' && (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-800 whitespace-nowrap">
                          <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          Senti dificuldade
                        </span>
                      )}
                      {rec.affectiveRating === null && (
                        <span className="text-xs text-slate-400">Sem avaliação</span>
                      )}
                      {rec.studentNote && (
                        <p className="text-xs text-slate-600 mt-1 max-w-xs leading-relaxed">
                          “{rec.studentNote}”
                        </p>
                      )}
                      {rec.studentExplanation && (
                        <p className="text-xs text-[#154360] mt-1.5 max-w-xs leading-relaxed bg-[#F8FBFE] border border-[#2874A6]/20 rounded-md px-2 py-1">
                          <span className="font-semibold">Explicação: </span>
                          {rec.studentExplanation}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500 leading-relaxed">
        Os registros ficam salvos localmente neste dispositivo com identificação por código anônimo
        (sem nome real do estudante) e já seguem uma estrutura padronizada para futura sincronização
        em nuvem quando o banco de questões estiver fechado.
      </p>
    </div>
  );
}

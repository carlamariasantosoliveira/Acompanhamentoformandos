import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArcElement,
  Chart,
  DoughnutController,
  Legend,
  PieController,
  Tooltip,
} from 'chart.js';
import ChartDataLabels from 'chartjs-plugin-datalabels';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clock,
  Download,
  Hourglass,
  Printer,
  RotateCcw,
  Search,
  User,
  Users,
  X,
} from 'lucide-react';
import type { Turma, Visita } from '../types';
import {
  buildCsvContent,
  computeFormandoSummaries,
  computeStats,
  extractYears,
  filterVisitas,
  formatDatePt,
  MESES_PT,
  RATINGS_ORDER,
  sortVisitasByDataDesc,
} from '../utils/visitas';
import { EstadoBadge, RatingBadge, TurmaBadge } from './StatusPill';

Chart.register(DoughnutController, PieController, ArcElement, Tooltip, Legend, ChartDataLabels);

interface CoordenadorPageProps {
  visitas: Visita[];
  turmas: Turma[];
  loading: boolean;
}

export function CoordenadorPage({ visitas, turmas, loading }: CoordenadorPageProps) {
  const [mes, setMes] = useState('');
  const [ano, setAno] = useState('');
  const [turma, setTurma] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFormando, setSelectedFormando] = useState<string | null>(null);
  const [expandedCodigo, setExpandedCodigo] = useState<string | null>(null);

  const ratingCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const estadoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ratingChartRef = useRef<Chart | null>(null);
  const estadoChartRef = useRef<Chart | null>(null);
  const individualRef = useRef<HTMLDivElement | null>(null);

  const years = useMemo(() => extractYears(visitas), [visitas]);

  const filteredVisitas = useMemo(
    () => sortVisitasByDataDesc(filterVisitas(visitas, { mes, ano, turma })),
    [visitas, mes, ano, turma]
  );

  const tableVisitas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return filteredVisitas;
    return filteredVisitas.filter(
      (v) =>
        v.formando.toLowerCase().includes(q) ||
        v.escola.toLowerCase().includes(q) ||
        v.feedback.toLowerCase().includes(q)
    );
  }, [filteredVisitas, searchQuery]);

  const stats = useMemo(() => computeStats(filteredVisitas), [filteredVisitas]);

  const formandos = useMemo(
    () => computeFormandoSummaries(filteredVisitas),
    [filteredVisitas]
  );

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (turma) parts.push(`Turma: ${turma}`);
    if (mes) {
      const m = MESES_PT.find((item) => item.value === mes);
      if (m) parts.push(m.label);
    }
    if (ano) parts.push(ano);
    return parts.length ? `${parts.join(' · ')} (${filteredVisitas.length} visita(s))` : '';
  }, [turma, mes, ano, filteredVisitas.length]);

  useEffect(() => {
    if (ratingChartRef.current) {
      ratingChartRef.current.destroy();
      ratingChartRef.current = null;
    }
    if (estadoChartRef.current) {
      estadoChartRef.current.destroy();
      estadoChartRef.current = null;
    }

    if (ratingCanvasRef.current && stats.total > 0) {
      const ratingColors = ['#059669', '#1d4ed8', '#475569', '#d97706', '#dc2626'];
      const ratingVals = RATINGS_ORDER.map((r) => stats.ratingCounts[r]);
      const ratingTotal = stats.ratingTotal;

      ratingChartRef.current = new Chart(ratingCanvasRef.current, {
        type: 'doughnut',
        data: {
          labels: [...RATINGS_ORDER],
          datasets: [
            {
              data: ratingVals,
              backgroundColor: ratingColors,
              borderColor: '#ffffff',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          cutout: '62%',
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: {
                color: '#475569',
                font: { size: 11, family: 'Plus Jakarta Sans' },
                padding: 12,
                boxWidth: 10,
                usePointStyle: true,
              },
            },
            tooltip: {
              callbacks: {
                label(ctx) {
                  const val = Number(ctx.parsed) || 0;
                  if (ratingTotal > 0) {
                    const pct = Math.round((val / ratingTotal) * 100);
                    return ` ${ctx.label}: ${val} (${pct}%)`;
                  }
                  return ` ${ctx.label}: ${val}`;
                },
              },
            },
            datalabels: {
              color: '#ffffff',
              font: { weight: 'bold', size: 11, family: 'JetBrains Mono' },
              formatter(val: number) {
                if (ratingTotal > 0 && val > 0) {
                  return `${Math.round((val / ratingTotal) * 100)}%`;
                }
                return '';
              },
            },
          },
        },
      });
    }

    if (estadoCanvasRef.current && stats.total > 0) {
      const totalEstado = stats.total;
      estadoChartRef.current = new Chart(estadoCanvasRef.current, {
        type: 'pie',
        data: {
          labels: ['Comprovado', 'Pendente'],
          datasets: [
            {
              data: [stats.comprovadas, stats.pendentes],
              backgroundColor: ['#059669', '#d97706'],
              borderColor: '#ffffff',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: {
              display: true,
              position: 'bottom',
              labels: {
                color: '#475569',
                font: { size: 11, family: 'Plus Jakarta Sans' },
                padding: 12,
                boxWidth: 10,
                usePointStyle: true,
              },
            },
            tooltip: {
              callbacks: {
                label(ctx) {
                  const val = Number(ctx.parsed) || 0;
                  if (totalEstado > 0) {
                    const pct = Math.round((val / totalEstado) * 100);
                    return ` ${ctx.label}: ${val} (${pct}%)`;
                  }
                  return ` ${ctx.label}: ${val}`;
                },
              },
            },
            datalabels: {
              color: '#ffffff',
              font: { weight: 'bold', size: 11, family: 'JetBrains Mono' },
              formatter(val: number) {
                if (totalEstado > 0 && val > 0) {
                  return `${Math.round((val / totalEstado) * 100)}%`;
                }
                return '';
              },
            },
          },
        },
      });
    }

    return () => {
      if (ratingChartRef.current) {
        ratingChartRef.current.destroy();
        ratingChartRef.current = null;
      }
      if (estadoChartRef.current) {
        estadoChartRef.current.destroy();
        estadoChartRef.current = null;
      }
    };
  }, [stats]);

  function handleClearFilter() {
    setMes('');
    setAno('');
    setTurma('');
  }

  function handleExportCsv() {
    const csv = buildCsvContent(filteredVisitas);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `acompanhamento-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleSelectFormando(nome: string) {
    setSelectedFormando(nome);
    setTimeout(() => {
      individualRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  }

  function toggleFeedbackRow(codigo: string) {
    setExpandedCodigo((prev) => (prev === codigo ? null : codigo));
  }

  const individualVisitas = useMemo(() => {
    if (!selectedFormando) return [];
    return sortVisitasByDataDesc(visitas.filter((v) => v.formando === selectedFormando));
  }, [visitas, selectedFormando]);

  const individualComp = useMemo(
    () => individualVisitas.filter((v) => v.estado === 'Comprovado').length,
    [individualVisitas]
  );

  const hojePt = new Date().toLocaleDateString('pt-PT');
  const hasFilters = Boolean(mes || ano || turma);

  return (
    <div className="animate-fade-up">
      {/* Print Header */}
      <div className="phdr">
        <img src={`${import.meta.env.BASE_URL}logo-ia.jpg`} alt="Logo IA na Educação" referrerPolicy="no-referrer" />
        <div>
          <div className="font-display text-base font-bold text-slate-900">
            Acompanhamento aos Formandos
          </div>
          <div className="text-xs text-slate-600 mt-0.5">
            O objetivo é apoiar, orientar e ajudar o formando na implementação de atividades
            planeadas com recurso a <strong>Inteligência Artificial</strong>.
          </div>
        </div>
      </div>

      {/* Editorial Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-blue-700 tracking-wide mb-1">
            Área do Coordenador · Monitorização
          </p>
          <h1 className="font-display text-2xl sm:text-[1.85rem] font-bold text-slate-900 leading-tight">
            Análise do Acompanhamento
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Indicadores de visitas, distribuição de avaliações, horas realizadas e relatórios individuais.
          </p>
        </div>

        <div className="np flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Imprimir</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      {/* Cohesive Filter Bar */}
      <section className="np card bg-white border border-slate-200 rounded-2xl px-4 py-3.5 mb-5 shadow-xs space-y-3">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Calendar className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Período:</span>
          </span>

          <select
            aria-label="Filtrar por mês"
            value={mes}
            onChange={(e) => setMes(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 cursor-pointer outline-none focus:border-blue-700"
          >
            <option value="">Todos os meses</option>
            {MESES_PT.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filtrar por ano"
            value={ano}
            onChange={(e) => setAno(e.target.value)}
            className="px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 bg-white text-slate-800 cursor-pointer outline-none focus:border-blue-700"
          >
            <option value="">Todos os anos</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleClearFilter}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              hasFilters
                ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                : 'bg-white text-slate-500 border-slate-200 hover:text-slate-800'
            }`}
          >
            <RotateCcw className="w-3 h-3" strokeWidth={2} />
            <span>Limpar</span>
          </button>

          {filterSummary && (
            <span className="text-xs text-blue-700 font-semibold sm:ml-auto tabular-nums">
              {filterSummary}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 flex-wrap pt-2 border-t border-slate-100">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 mr-1">
            <Users className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Turma:</span>
          </span>
          <button
            type="button"
            onClick={() => setTurma('')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              turma === ''
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
            }`}
          >
            Todas
          </button>
          {turmas.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTurma(t.nome)}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                turma === t.nome
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {t.nome}
            </button>
          ))}
        </div>
      </section>

      {/* Clean 6-Metric Architectural KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Total Visitas
            </span>
            <Calendar className="w-3.5 h-3.5 text-blue-700" strokeWidth={2} />
          </div>
          <div
            data-testid="stat-total-visitas"
            className="font-display text-2xl font-bold text-slate-900 tabular-nums"
          >
            {loading ? '—' : stats.total}
          </div>
        </div>

        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Comprovadas
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
          </div>
          <div
            data-testid="stat-comprovadas"
            className="font-display text-2xl font-bold text-emerald-700 tabular-nums"
          >
            {loading ? '—' : stats.comprovadas}
          </div>
        </div>

        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Pendentes
            </span>
            <Hourglass className="w-3.5 h-3.5 text-amber-600" strokeWidth={2} />
          </div>
          <div
            data-testid="stat-pendentes"
            className="font-display text-2xl font-bold text-amber-700 tabular-nums"
          >
            {loading ? '—' : stats.pendentes}
          </div>
        </div>

        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Formandos
            </span>
            <User className="w-3.5 h-3.5 text-slate-700" strokeWidth={2} />
          </div>
          <div
            data-testid="stat-formandos"
            className="font-display text-2xl font-bold text-slate-900 tabular-nums"
          >
            {loading ? '—' : stats.formandosCount}
          </div>
        </div>

        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Total Horas
            </span>
            <Clock className="w-3.5 h-3.5 text-blue-700" strokeWidth={2} />
          </div>
          <div className="font-display text-2xl font-bold text-slate-900 tabular-nums">
            {loading ? '—' : `${stats.totalHoras.toFixed(1)}h`}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">1.5h por visita</div>
        </div>

        <div className="stat bg-white border border-slate-200 rounded-xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">
              Horas Comprov.
            </span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" strokeWidth={2} />
          </div>
          <div className="font-display text-2xl font-bold text-emerald-700 tabular-nums">
            {loading ? '—' : `${stats.horasComprovadas.toFixed(1)}h`}
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">validadas</div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
        <div className="cc bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Avaliação (%)
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {stats.ratingTotal} avaliada(s)
            </span>
          </div>
          <div className="h-[220px] flex items-center justify-center">
            {stats.total === 0 ? (
              <p className="text-xs text-slate-400">Sem dados para os filtros selecionados.</p>
            ) : (
              <canvas ref={ratingCanvasRef} aria-label="Gráfico de avaliações em percentagem" />
            )}
          </div>
        </div>

        <div className="cc bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Estado (%)
            </h2>
            <span className="text-xs text-slate-500 tabular-nums">
              {stats.total} visita(s)
            </span>
          </div>
          <div className="h-[220px] flex items-center justify-center">
            {stats.total === 0 ? (
              <p className="text-xs text-slate-400">Sem dados para os filtros selecionados.</p>
            ) : (
              <canvas ref={estadoCanvasRef} aria-label="Gráfico de estado em percentagem" />
            )}
          </div>
        </div>
      </div>

      {/* Lower Split: Relatório Geral + Relatório Individual Directory */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6 items-start">
        {/* Relatório Geral */}
        <section className="card bg-white border border-slate-200 rounded-2xl p-5 shadow-xs min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Relatório Geral
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {tableVisitas.length} visita(s) listada(s) · Clique numa linha com comentário para ler o feedback completo
              </p>
            </div>

            <div className="np flex items-center gap-2 flex-wrap">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  strokeWidth={2}
                />
                <input
                  type="search"
                  aria-label="Pesquisar no relatório geral"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar..."
                  className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900 outline-none focus:border-blue-700 w-44"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    '#',
                    'Data',
                    'Hora',
                    'Escola',
                    'Formando',
                    'Turma',
                    'Estado',
                    'Classif.',
                    'Feedback',
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-slate-200"
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-slate-400">
                      A carregar...
                    </td>
                  </tr>
                ) : tableVisitas.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-10 text-slate-400">
                      Sem visitas.
                    </td>
                  </tr>
                ) : (
                  tableVisitas.map((v, idx) => {
                    const hasFeedback = Boolean(v.feedback && v.feedback.trim().length > 0);
                    const isLongFeedback = v.feedback.length > 44;
                    const fbShort = isLongFeedback
                      ? `${v.feedback.slice(0, 44)}...`
                      : v.feedback || '—';
                    const isExpanded = expandedCodigo === v.codigo;

                    return (
                      <Fragment key={v.codigo}>
                        <tr
                          onClick={hasFeedback ? () => toggleFeedbackRow(v.codigo) : undefined}
                          className={`transition-colors ${
                            hasFeedback
                              ? 'hover:bg-blue-50/40 cursor-pointer'
                              : 'hover:bg-slate-50/80'
                          } ${isExpanded ? 'bg-blue-50/50' : ''}`}
                        >
                          <td className="px-3 py-2.5 align-middle tabular-nums text-slate-400">
                            {idx + 1}
                          </td>
                          <td className="px-3 py-2.5 align-middle tabular-nums text-slate-600 whitespace-nowrap">
                            {formatDatePt(v.data)}
                          </td>
                          <td className="px-3 py-2.5 align-middle tabular-nums text-slate-600 whitespace-nowrap">
                            {v.hora || '—'}
                          </td>
                          <td className="px-3 py-2.5 align-middle text-slate-700 max-w-[160px]">
                            <span className="line-clamp-2">{v.escola || '—'}</span>
                          </td>
                          <td className="px-3 py-2.5 align-middle font-medium text-slate-900">
                            {v.formando || '—'}
                          </td>
                          <td className="px-3 py-2.5 align-middle">
                            <TurmaBadge turma={v.turma} />
                          </td>
                          <td className="px-3 py-2.5 align-middle">
                            <EstadoBadge estado={v.estado} compact />
                          </td>
                          <td className="px-3 py-2.5 align-middle">
                            <RatingBadge rating={v.rating} />
                          </td>
                          <td className="px-3 py-2.5 align-middle text-slate-600 max-w-[210px]">
                            {hasFeedback ? (
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={
                                  isExpanded
                                    ? `Recolher feedback de ${v.formando}`
                                    : `Expandir feedback de ${v.formando}`
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleFeedbackRow(v.codigo);
                                }}
                                className="inline-flex items-center gap-1.5 text-left text-slate-700 hover:text-blue-700 transition-colors cursor-pointer w-full"
                              >
                                <span className="truncate">{fbShort}</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3.5 h-3.5 text-blue-700 shrink-0" strokeWidth={2} />
                                ) : (
                                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" strokeWidth={2} />
                                )}
                              </button>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                          </td>
                        </tr>

                        {isExpanded && hasFeedback && (
                          <tr className="bg-slate-50/90">
                            <td colSpan={9} className="px-4 py-3 border-t border-slate-200/80">
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                                  <span className="font-semibold text-slate-900 mr-1.5">
                                    Feedback completo:
                                  </span>
                                  {v.feedback}
                                </div>
                                <div className="text-[11px] text-slate-500 shrink-0 tabular-nums whitespace-nowrap">
                                  <span className="font-mono text-blue-700 font-semibold mr-2">
                                    {v.codigo}
                                  </span>
                                  {v.data_av ? `Avaliado em ${v.data_av}` : ''}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Relatório Individual por Formando Directory */}
        <section className="card bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
          <div className="mb-3 pb-3 border-b border-slate-100">
            <h2 className="font-display text-base font-bold text-slate-900">
              Relatório Individual por Formando
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Clique num formando para abrir o relatório individual.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              A carregar...
            </div>
          ) : formandos.length === 0 ? (
            <div className="text-center py-8 text-slate-400 text-xs">
              Nenhum formando encontrado.
            </div>
          ) : (
            <div className="space-y-1.5 max-h-[540px] overflow-y-auto pr-0.5">
              {formandos.map((f) => {
                const isSelected = selectedFormando === f.nome;
                return (
                  <button
                    key={f.nome}
                    type="button"
                    onClick={() => handleSelectFormando(f.nome)}
                    className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 border rounded-xl transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-700 text-slate-900'
                        : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-xs text-slate-900 truncate">
                        {f.nome}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                        {f.total} visita(s) · {f.comprovadas} comprovada(s)
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-mono text-[11px] font-semibold text-blue-700 tabular-nums">
                        {f.comprovadas}/{f.total}
                      </span>
                      <ChevronRight className="w-4 h-4 text-slate-400" strokeWidth={1.8} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Painel Relatório Individual */}
      {selectedFormando && (
        <section ref={individualRef} className="animate-fade-up mt-6">
          <div className="rep bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
            <div className="flex justify-between items-start gap-4 mb-5 pb-4 border-b border-slate-200 flex-wrap">
              <div>
                <div className="font-display text-lg font-bold text-slate-900">
                  Acompanhamento aos Formandos
                </div>
                <div className="text-xs text-slate-500 mt-0.5">
                  Relatório Individual - {hojePt}
                </div>
              </div>
              <div className="text-right">
                <div className="font-display text-base font-bold text-blue-700">
                  {selectedFormando}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  {individualVisitas.length} visita(s) · {individualComp} comprovada(s)
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full border-collapse text-xs">
                <thead className="bg-slate-50">
                  <tr>
                    {['#', 'Data', 'Hora', 'Escola', 'Estado', 'Classif.', 'Feedback'].map(
                      (col) => (
                        <th
                          key={col}
                          className="px-3 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-slate-200"
                        >
                          {col}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {individualVisitas.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-6 text-slate-400">
                        Sem visitas.
                      </td>
                    </tr>
                  ) : (
                    individualVisitas.map((v, idx) => (
                      <tr key={v.codigo} className="hover:bg-slate-50/80">
                        <td className="px-3 py-2.5 align-middle tabular-nums text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="px-3 py-2.5 align-middle tabular-nums text-slate-600 whitespace-nowrap">
                          {formatDatePt(v.data)}
                        </td>
                        <td className="px-3 py-2.5 align-middle tabular-nums text-slate-600 whitespace-nowrap">
                          {v.hora || '—'}
                        </td>
                        <td className="px-3 py-2.5 align-middle text-slate-700">
                          {v.escola || '—'}
                        </td>
                        <td className="px-3 py-2.5 align-middle">
                          <EstadoBadge estado={v.estado} compact />
                        </td>
                        <td className="px-3 py-2.5 align-middle">
                          <RatingBadge rating={v.rating} />
                        </td>
                        <td className="px-3 py-2.5 align-middle text-slate-600 max-w-[260px]">
                          {v.feedback || '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-500 flex justify-between flex-wrap gap-2">
              <span>
                Total: <strong className="text-slate-900">{individualVisitas.length}</strong> · Comprovadas:{' '}
                <strong className="text-emerald-700">{individualComp}</strong>
              </span>
              <span>Emitido em {hojePt}</span>
            </div>
          </div>

          <div className="np flex gap-2 mt-3">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedFormando(null)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-slate-900 text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Fechar</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

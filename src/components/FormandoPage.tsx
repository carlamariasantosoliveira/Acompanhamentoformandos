import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Award,
  BadgeCheck,
  CheckCircle2,
  KeyRound,
  MinusCircle,
  Printer,
  RotateCcw,
  Search,
  ThumbsUp,
} from 'lucide-react';
import backdropImg from '../assets/images/editorial_cobalt_backdrop_1795238760786.jpg';
import { evaluateVisita, fetchVisitaByCode } from '../firebase/repository';
import type { RatingVisita, Visita } from '../types';
import { formatDatePt } from '../utils/visitas';

const RATING_OPTIONS: {
  value: Exclude<RatingVisita, ''>;
  Icon: typeof Award;
  activeClass: string;
}[] = [
  {
    value: 'Excelente',
    Icon: Award,
    activeClass: 'bg-emerald-50 border-emerald-600 text-emerald-800 ring-2 ring-emerald-600/15',
  },
  {
    value: 'Muito Bom',
    Icon: ThumbsUp,
    activeClass: 'bg-blue-50 border-blue-700 text-blue-800 ring-2 ring-blue-700/15',
  },
  {
    value: 'Bom',
    Icon: CheckCircle2,
    activeClass: 'bg-slate-100 border-slate-700 text-slate-900 ring-2 ring-slate-700/15',
  },
  {
    value: 'Suficiente',
    Icon: MinusCircle,
    activeClass: 'bg-amber-50 border-amber-600 text-amber-800 ring-2 ring-amber-600/15',
  },
  {
    value: 'Insuficiente',
    Icon: AlertTriangle,
    activeClass: 'bg-rose-50 border-rose-600 text-rose-800 ring-2 ring-rose-600/15',
  },
];

interface FormandoPageProps {
  initialCode?: string;
}

export function FormandoPage({ initialCode = '' }: FormandoPageProps) {
  const [codigoInput, setCodigoInput] = useState(() => initialCode.trim().toUpperCase());
  const [alertMsg, setAlertMsg] = useState('');
  const [verifying, setVerifying] = useState(false);

  const [visitaAtiva, setVisitaAtiva] = useState<Visita | null>(null);
  const [rating, setRating] = useState<Exclude<RatingVisita, ''> | ''>('');
  const [feedback, setFeedback] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [comprovativo, setComprovativo] = useState<{
    visita: Visita;
    rating: Exclude<RatingVisita, ''>;
    feedback: string;
    dataAv: string;
  } | null>(null);

  const autoVerifiedRef = useRef<string>('');

  const currentStep = comprovativo ? 3 : visitaAtiva ? 2 : 1;

  async function verifyCode(rawCode: string) {
    const cod = rawCode.trim().toUpperCase();
    if (!cod) {
      setAlertMsg('Introduza o código da visita.');
      return;
    }

    setVerifying(true);
    setAlertMsg('');
    try {
      const found = await fetchVisitaByCode(cod);
      if (!found) {
        setVisitaAtiva(null);
        setAlertMsg('Código não encontrado.');
        return;
      }
      if (found.estado === 'Comprovado') {
        setVisitaAtiva(null);
        setAlertMsg('Esta visita já foi avaliada. Só é permitida uma avaliação.');
        return;
      }
      setVisitaAtiva(found);
      setRating('');
      setFeedback('');
    } catch (err) {
      setAlertMsg(
        `Erro: ${err instanceof Error ? err.message : 'Não foi possível verificar o código.'}`
      );
    } finally {
      setVerifying(false);
    }
  }

  useEffect(() => {
    const clean = initialCode.trim().toUpperCase();
    if (clean && autoVerifiedRef.current !== clean) {
      autoVerifiedRef.current = clean;
      setCodigoInput(clean);
      void verifyCode(clean);
    }
  }, [initialCode]);

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    await verifyCode(codigoInput);
  }

  async function handleSubmitEvaluation(e: FormEvent) {
    e.preventDefault();
    if (!visitaAtiva) return;
    if (!rating) {
      setAlertMsg('Selecione uma classificação.');
      return;
    }

    setSubmitting(true);
    setAlertMsg('');
    const now = new Date();
    const dataAv = `${now.toLocaleDateString('pt-PT')} ${now.toLocaleTimeString('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
    const fbClean = feedback.trim();

    try {
      await evaluateVisita({
        codigo: visitaAtiva.codigo,
        rating,
        feedback: fbClean,
        data_av: dataAv,
      });
      setComprovativo({
        visita: visitaAtiva,
        rating,
        feedback: fbClean,
        dataAv,
      });
      setVisitaAtiva(null);
    } catch (err) {
      setAlertMsg(
        `Erro: ${err instanceof Error ? err.message : 'Não foi possível submeter a avaliação.'}`
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setComprovativo(null);
    setVisitaAtiva(null);
    setCodigoInput('');
    setRating('');
    setFeedback('');
    setAlertMsg('');
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.has('codigo')) {
        params.delete('codigo');
        const nextSearch = params.toString();
        window.history.replaceState(
          {},
          '',
          `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`
        );
      }
    }
  }

  return (
    <div className="animate-fade-up max-w-2xl mx-auto">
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
      <div className="mb-6">
        <p className="text-xs font-semibold text-emerald-700 tracking-wide mb-1">
          Área do Formando · Validação e Avaliação
        </p>
        <h1 className="font-display text-2xl sm:text-[1.85rem] font-bold text-slate-900 leading-tight">
          Avaliar Visita
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Introduza o código entregue pelo formador para confirmar a visita e registar a sua avaliação.
        </p>

        {/* Clean Step Indicator */}
        <ol className="np mt-5 grid grid-cols-3 gap-2 text-xs">
          {[
            { num: 1, label: 'Verificar código' },
            { num: 2, label: 'Avaliar sessão' },
            { num: 3, label: 'Comprovativo' },
          ].map((s) => {
            const active = currentStep === s.num;
            const done = currentStep > s.num;
            return (
              <li
                key={s.num}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-colors ${
                  active
                    ? 'bg-white border-blue-700 text-slate-900 font-semibold shadow-xs'
                    : done
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800 font-medium'
                      : 'bg-slate-100/70 border-slate-200 text-slate-500'
                }`}
              >
                <span
                  className={`font-mono text-[11px] font-bold ${
                    active ? 'text-blue-700' : done ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  0{s.num}
                </span>
                <span className="truncate">{s.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      {!comprovativo ? (
        <div className="space-y-5">
          {/* Código da Visita */}
          <section className="card bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Código da Visita
              </h2>
            </div>

            {alertMsg && (
              <div
                role="alert"
                className="bg-rose-50 text-rose-700 border border-rose-200 rounded-lg px-3.5 py-2.5 text-xs mb-4 font-medium"
              >
                {alertMsg}
              </div>
            )}

            <form onSubmit={handleVerify} className="flex gap-3 items-end flex-wrap sm:flex-nowrap">
              <div className="flex-1 min-w-[180px]">
                <label
                  htmlFor="fb-cod"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Código
                </label>
                <input
                  id="fb-cod"
                  type="text"
                  value={codigoInput}
                  onChange={(e) => setCodigoInput(e.target.value.toUpperCase())}
                  placeholder="VIS-XXXX"
                  className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg bg-white text-slate-900 font-mono text-base font-bold tracking-[0.14em] uppercase outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <button
                type="submit"
                disabled={verifying}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap h-[46px]"
              >
                <Search className="w-4 h-4" strokeWidth={2} />
                <span>{verifying ? 'A verificar...' : 'Verificar'}</span>
              </button>
            </form>
          </section>

          {/* Detalhes + Formulário de Avaliação */}
          {visitaAtiva && (
            <div className="space-y-5 animate-fade-up">
              <section className="card bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
                <h2 className="font-display text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
                  Detalhes da Visita
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="det-escola"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Escola
                    </label>
                    <input
                      id="det-escola"
                      value={visitaAtiva.escola}
                      readOnly
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 text-sm cursor-default"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="det-formando"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Formando
                    </label>
                    <input
                      id="det-formando"
                      value={visitaAtiva.formando}
                      readOnly
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 text-sm cursor-default"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="det-data"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Data
                    </label>
                    <input
                      id="det-data"
                      value={formatDatePt(visitaAtiva.data)}
                      readOnly
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 text-sm tabular-nums cursor-default"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="det-hora"
                      className="block text-xs font-semibold text-slate-600 mb-1"
                    >
                      Hora
                    </label>
                    <input
                      id="det-hora"
                      value={visitaAtiva.hora}
                      readOnly
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 text-slate-800 text-sm tabular-nums cursor-default"
                    />
                  </div>
                </div>
              </section>

              <section className="card bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-xs">
                <h2 className="font-display text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
                  Avaliar a Sessão
                </h2>
                <form onSubmit={handleSubmitEvaluation} className="space-y-4">
                  <div>
                    <span className="block text-xs font-semibold text-slate-700 mb-2">
                      Classificação *
                    </span>
                    <div
                      className="grid grid-cols-2 sm:grid-cols-3 gap-2"
                      role="radiogroup"
                      aria-label="Classificação"
                    >
                      {RATING_OPTIONS.map(({ value, Icon, activeClass }) => {
                        const selected = rating === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            role="radio"
                            aria-checked={selected}
                            onClick={() => setRating(value)}
                            className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                              selected
                                ? activeClass
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
                            <span>{value}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="fb-txt"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Feedback (opcional)
                    </label>
                    <textarea
                      id="fb-txt"
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                      placeholder="Partilhe a sua opinião sobre a sessão de acompanhamento..."
                      rows={3}
                      className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 resize-y"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                    <span>{submitting ? 'A guardar...' : 'Confirmar e Comprovar Visita'}</span>
                  </button>
                </form>
              </section>
            </div>
          )}
        </div>
      ) : (
        /* Comprovativo Digital */
        <section className="animate-fade-up">
          <div className="comprov rounded-2xl p-7 sm:p-8 bg-slate-900 text-white border border-slate-800 shadow-sm relative overflow-hidden">
            <img
              src={backdropImg}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover opacity-20 pointer-events-none select-none"
            />
            <div className="relative z-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                <BadgeCheck className="w-6 h-6" strokeWidth={2} />
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                Visita Comprovada!
              </h2>
              <p className="text-xs text-slate-300 mt-1">
                Avaliação registada com sucesso na plataforma
              </p>

              <div className="mt-6 rounded-xl bg-white/[0.06] border border-white/15 p-5 text-left text-sm space-y-2.5">
                <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-slate-400 text-xs">Código</span>
                  <span className="font-mono font-semibold text-white">
                    {comprovativo.visita.codigo}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-slate-400 text-xs">Escola</span>
                  <span className="font-medium text-white text-right">
                    {comprovativo.visita.escola}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-slate-400 text-xs">Formando</span>
                  <span className="font-medium text-white text-right">
                    {comprovativo.visita.formando}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-slate-400 text-xs">Data e Hora</span>
                  <span className="font-medium text-white tabular-nums text-right">
                    {formatDatePt(comprovativo.visita.data)} às {comprovativo.visita.hora}
                  </span>
                </div>
                <div className="flex justify-between gap-4 border-b border-white/10 pb-2">
                  <span className="text-slate-400 text-xs">Classificação</span>
                  <span className="font-semibold text-emerald-300 text-right">
                    {comprovativo.rating}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-slate-400 text-xs">Avaliado em</span>
                  <span className="font-medium text-white tabular-nums text-right">
                    {comprovativo.dataAv}
                  </span>
                </div>
                {comprovativo.feedback && (
                  <div className="pt-2 border-t border-white/10">
                    <span className="block text-slate-400 text-xs mb-1">Feedback</span>
                    <p className="text-slate-200 text-xs leading-relaxed">
                      {comprovativo.feedback}
                    </p>
                  </div>
                )}
              </div>

              <p className="text-[11px] text-slate-400 mt-4">
                Comprovativo da visita de acompanhamento realizada e avaliada pelo formando.
              </p>
            </div>
          </div>

          <div className="np flex gap-2.5 flex-wrap justify-center mt-4">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={2} />
              <span>Nova Avaliação</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

import { useMemo, useState, type FormEvent } from 'react';
import {
  Check,
  CheckCircle2,
  ClipboardCopy,
  KeyRound,
  Link2,
  MessageSquareText,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  createTurma,
  createVisita,
  deleteTurma,
  deleteVisita,
} from '../firebase/repository';
import type { Turma, Visita } from '../types';
import { formatDatePt, generateVisitCode } from '../utils/visitas';
import { ConfirmDialog } from './ConfirmDialog';
import { EstadoBadge, RatingBadge, TurmaBadge } from './StatusPill';

interface FormadorPageProps {
  visitas: Visita[];
  turmas: Turma[];
  loading: boolean;
}

export function FormadorPage({ visitas, turmas, loading }: FormadorPageProps) {
  const [turmaNome, setTurmaNome] = useState('');
  const [turmaAlert, setTurmaAlert] = useState<{ msg: string; ok: boolean } | null>(null);
  const [creatingTurma, setCreatingTurma] = useState(false);

  const [escola, setEscola] = useState('');
  const [formando, setFormando] = useState('');
  const [turma, setTurma] = useState('');
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [hora, setHora] = useState('');
  const [visitaAlert, setVisitaAlert] = useState<{ msg: string; ok: boolean } | null>(null);
  const [creatingVisita, setCreatingVisita] = useState(false);

  const [generatedCode, setGeneratedCode] = useState<{
    codigo: string;
    formando: string;
    escola: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [copiedLinkKey, setCopiedLinkKey] = useState<string | null>(null);
  const [listAlert, setListAlert] = useState<{ msg: string; ok: boolean } | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [turmaFilter, setTurmaFilter] = useState('');
  const [feedbackModal, setFeedbackModal] = useState<Visita | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<
    | { type: 'turma'; id: number; nome: string }
    | { type: 'visita'; codigo: string; formando: string }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const filteredVisitas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return visitas.filter((v) => {
      if (turmaFilter && v.turma !== turmaFilter) return false;
      if (!q) return true;
      return (
        v.codigo.toLowerCase().includes(q) ||
        v.formando.toLowerCase().includes(q) ||
        v.escola.toLowerCase().includes(q)
      );
    });
  }, [visitas, searchQuery, turmaFilter]);

  const comprovadasCount = useMemo(
    () => visitas.filter((v) => v.estado === 'Comprovado').length,
    [visitas]
  );

  function buildFormandoLink(codigo: string): string {
    if (typeof window === 'undefined') return `?codigo=${codigo}`;
    return `${window.location.origin}${window.location.pathname}?codigo=${encodeURIComponent(codigo)}`;
  }

  async function writeClipboard(text: string) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
    }
  }

  async function handleCopyCode(codigo: string) {
    try {
      await writeClipboard(codigo);
      setCopiedKey(codigo);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === codigo ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in restricted context; ignore silently
    }
  }

  async function handleCopyLink(codigo: string) {
    try {
      await writeClipboard(buildFormandoLink(codigo));
      setCopiedLinkKey(codigo);
      setTimeout(() => {
        setCopiedLinkKey((prev) => (prev === codigo ? null : prev));
      }, 2000);
    } catch {
      // Clipboard blocked in restricted context; ignore silently
    }
  }

  async function handleCreateTurma(e: FormEvent) {
    e.preventDefault();
    const nome = turmaNome.trim();
    if (!nome) {
      setTurmaAlert({ msg: 'Introduza o nome da turma.', ok: false });
      return;
    }
    const exists = turmas.some((t) => t.nome.toLowerCase() === nome.toLowerCase());
    if (exists) {
      setTurmaAlert({ msg: 'Já existe uma turma com esse nome.', ok: false });
      return;
    }

    setCreatingTurma(true);
    try {
      await createTurma(nome);
      setTurmaNome('');
      setTurmaAlert({ msg: 'Turma criada com sucesso.', ok: true });
      setTimeout(() => setTurmaAlert(null), 5000);
    } catch (err) {
      setTurmaAlert({
        msg: `Erro: ${err instanceof Error ? err.message : 'Não foi possível criar a turma.'}`,
        ok: false,
      });
    } finally {
      setCreatingTurma(false);
    }
  }

  async function handleCreateVisita(e: FormEvent) {
    e.preventDefault();
    if (!escola.trim() || !formando.trim() || !data || !hora || !turma) {
      setVisitaAlert({ msg: 'Preencha todos os campos incluindo a turma.', ok: false });
      return;
    }

    setCreatingVisita(true);
    setVisitaAlert(null);
    const existingCodes = new Set(visitas.map((v) => v.codigo));
    const codigo = generateVisitCode(existingCodes);

    try {
      const formandoClean = formando.trim();
      const escolaClean = escola.trim();
      await createVisita({
        codigo,
        escola: escolaClean,
        formando: formandoClean,
        turma,
        data,
        hora,
      });
      setGeneratedCode({ codigo, formando: formandoClean, escola: escolaClean });
      setEscola('');
      setFormando('');
      setData(new Date().toISOString().slice(0, 10));
      setHora('');
    } catch (err) {
      setVisitaAlert({
        msg: `Erro: ${err instanceof Error ? err.message : 'Não foi possível registar a visita.'}`,
        ok: false,
      });
    } finally {
      setCreatingVisita(false);
    }
  }

  async function handleConfirmDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      if (confirmTarget.type === 'turma') {
        await deleteTurma(confirmTarget.id);
      } else {
        await deleteVisita(confirmTarget.codigo);
      }
      setConfirmTarget(null);
    } catch (err) {
      setListAlert({
        msg: `Erro: ${err instanceof Error ? err.message : 'Não foi possível eliminar.'}`,
        ok: false,
      });
      setConfirmTarget(null);
    } finally {
      setDeleting(false);
    }
  }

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

      {/* Editorial Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-blue-700 tracking-wide mb-1">
            Área do Formador · Gestão de Visitas
          </p>
          <h1 className="font-display text-2xl sm:text-[1.85rem] font-bold text-slate-900 leading-tight">
            Registar Visita
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Crie novas visitas de acompanhamento, gere códigos únicos e partilhe o link direto com o formando.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs text-slate-500 shrink-0 tabular-nums">
          <div>
            <span className="font-semibold text-slate-900">{visitas.length}</span> visitas
          </div>
          <span aria-hidden="true">·</span>
          <div>
            <span className="font-semibold text-emerald-700">{comprovadasCount}</span> comprovadas
          </div>
          <span aria-hidden="true">·</span>
          <div>
            <span className="font-semibold text-slate-900">{turmas.length}</span> turmas
          </div>
        </div>
      </div>

      {/* Main 2-Column Editorial Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[340px_1fr] gap-5 items-start">
        {/* Left Column: Generated Code + Nova Visita + Gerir Turmas */}
        <div className="space-y-5">
          {/* Generated Code Spotlight */}
          {generatedCode && (
            <section
              aria-live="polite"
              className="card bg-slate-900 text-white rounded-2xl p-6 shadow-sm border border-slate-800 relative overflow-hidden animate-fade-up"
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" strokeWidth={2} />
                  <span>Código Gerado!</span>
                </div>
                <button
                  type="button"
                  onClick={() => setGeneratedCode(null)}
                  className="text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  + Nova visita
                </button>
              </div>

              <div className="rounded-xl bg-white/5 border border-white/10 p-5 text-center my-2">
                <div className="font-mono text-3xl font-bold tracking-[0.18em] text-white">
                  {generatedCode.codigo}
                </div>
                <div className="text-[11px] text-slate-400 uppercase tracking-widest mt-1.5">
                  Código único da visita
                </div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed mt-3">
                Partilhe o código ou o link direto com <strong className="text-white">{generatedCode.formando}</strong> ({generatedCode.escola}) para abrir a avaliação já preenchida.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleCopyCode(generatedCode.codigo)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
                >
                  {copiedKey === generatedCode.codigo ? (
                    <>
                      <Check className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Copiar código</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => handleCopyLink(generatedCode.codigo)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white/10 hover:bg-white/20 text-white border border-white/15 transition-colors cursor-pointer"
                >
                  {copiedLinkKey === generatedCode.codigo ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" strokeWidth={2} />
                      <span>Link copiado</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" strokeWidth={2} />
                      <span>Copiar link</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          )}

          {/* Nova Visita Form Card */}
          <section className="card bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center shrink-0">
                <KeyRound className="w-3.5 h-3.5" strokeWidth={2} />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Nova Visita
              </h2>
            </div>

            {visitaAlert && (
              <div
                role="alert"
                className={`px-3 py-2 rounded-lg text-xs mb-3.5 font-medium border ${
                  visitaAlert.ok
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {visitaAlert.msg}
              </div>
            )}

            <form onSubmit={handleCreateVisita} className="space-y-3.5">
              <div>
                <label
                  htmlFor="f-escola"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Escola *
                </label>
                <input
                  id="f-escola"
                  type="text"
                  value={escola}
                  onChange={(e) => setEscola(e.target.value)}
                  placeholder="Ex: EB 2,3 de Setúbal"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="f-formando"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Formando *
                </label>
                <input
                  id="f-formando"
                  type="text"
                  value={formando}
                  onChange={(e) => setFormando(e.target.value)}
                  placeholder="Nome completo"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>

              <div>
                <label
                  htmlFor="f-turma"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Turma *
                </label>
                <select
                  id="f-turma"
                  value={turma}
                  onChange={(e) => setTurma(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                >
                  <option value="">-- Seleciona a turma --</option>
                  {turmas.map((t) => (
                    <option key={t.id} value={t.nome}>
                      {t.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="f-data"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Data *
                  </label>
                  <input
                    id="f-data"
                    type="date"
                    value={data}
                    onChange={(e) => setData(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 tabular-nums"
                  />
                </div>

                <div>
                  <label
                    htmlFor="f-hora"
                    className="block text-xs font-semibold text-slate-700 mb-1"
                  >
                    Hora *
                  </label>
                  <input
                    id="f-hora"
                    type="time"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15 tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={creatingVisita}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" strokeWidth={2} />
                <span>{creatingVisita ? 'A guardar...' : 'Gerar Código de Visita'}</span>
              </button>
            </form>
          </section>

          {/* Gerir Turmas Card */}
          <section className="card bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
              <div className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5" strokeWidth={2} />
              </div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Gerir Turmas
              </h2>
            </div>

            {turmaAlert && (
              <div
                role="status"
                className={`px-3 py-2 rounded-lg text-xs mb-3 font-medium border ${
                  turmaAlert.ok
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'
                }`}
              >
                {turmaAlert.msg}
              </div>
            )}

            <form onSubmit={handleCreateTurma} className="flex gap-2 items-end">
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="turma-nome"
                  className="block text-xs font-semibold text-slate-700 mb-1"
                >
                  Nome da Turma
                </label>
                <input
                  id="turma-nome"
                  type="text"
                  value={turmaNome}
                  onChange={(e) => setTurmaNome(e.target.value)}
                  placeholder="Ex: Turma A - 2025/26"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                />
              </div>
              <button
                type="submit"
                disabled={creatingTurma}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap h-[38px]"
              >
                + Criar Turma
              </button>
            </form>

            <div className="mt-4 divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {loading ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  A carregar turmas...
                </div>
              ) : turmas.length === 0 ? (
                <div className="text-center py-6 text-slate-400 text-xs">
                  Sem turmas criadas.
                </div>
              ) : (
                turmas.map((t) => {
                  const count = visitas.filter((v) => v.turma === t.nome).length;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between px-3.5 py-2.5 bg-white hover:bg-slate-50 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {t.nome}
                        </div>
                        <div className="text-xs text-slate-500 tabular-nums">
                          {count} visita(s) associada(s)
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Apagar turma ${t.nome}`}
                        onClick={() => setConfirmTarget({ type: 'turma', id: t.id, nome: t.nome })}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" strokeWidth={1.8} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        {/* Right Column: Histórico de Visitas */}
        <section className="card bg-white border border-slate-200 rounded-2xl p-5 shadow-xs min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Histórico de Visitas
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {filteredVisitas.length} de {visitas.length} visita(s) apresentada(s)
              </p>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={2}
              />
              <input
                type="search"
                aria-label="Pesquisar visitas"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Pesquisar formando, escola..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-slate-50 focus:bg-white text-slate-900 outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
              />
            </div>
          </div>

          {/* Quick Turma Filter Pills */}
          {turmas.length > 0 && (
            <div className="np flex items-center gap-1.5 flex-wrap mb-4">
              <button
                type="button"
                onClick={() => setTurmaFilter('')}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  turmaFilter === ''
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
                  onClick={() => setTurmaFilter(t.nome)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    turmaFilter === t.nome
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                  }`}
                >
                  {t.nome}
                </button>
              ))}
            </div>
          )}

          {listAlert && (
            <div
              role="alert"
              className="bg-rose-50 text-rose-700 border border-rose-200 rounded-lg px-3 py-2 text-xs mb-3 font-medium"
            >
              {listAlert.msg}
            </div>
          )}

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-xs">
              <thead className="bg-slate-50">
                <tr>
                  {[
                    'Código',
                    'Data / Hora',
                    'Escola',
                    'Formando',
                    'Turma',
                    'Estado',
                    'Classif.',
                  ].map((col) => (
                    <th
                      key={col}
                      className="px-2.5 py-2.5 text-left text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-slate-200"
                    >
                      {col}
                    </th>
                  ))}
                  <th className="np px-2.5 py-2.5 text-right text-[11px] font-semibold text-slate-500 uppercase tracking-wider whitespace-nowrap border-b border-slate-200">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      A carregar visitas...
                    </td>
                  </tr>
                ) : filteredVisitas.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      Sem visitas para apresentar.
                    </td>
                  </tr>
                ) : (
                  filteredVisitas.map((v) => (
                    <tr key={v.codigo} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-2.5 py-2.5 align-middle whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <span className="font-mono font-semibold text-blue-700">
                            {v.codigo}
                          </span>
                          <button
                            type="button"
                            aria-label={`Copiar código ${v.codigo}`}
                            onClick={() => handleCopyCode(v.codigo)}
                            className="np p-1 rounded text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                            title="Copiar código"
                          >
                            {copiedKey === v.codigo ? (
                              <Check className="w-3 h-3 text-emerald-600" strokeWidth={2.2} />
                            ) : (
                              <ClipboardCopy className="w-3 h-3" strokeWidth={1.8} />
                            )}
                          </button>
                          {v.estado === 'Pendente' && (
                            <button
                              type="button"
                              aria-label={`Copiar link para formando ${v.codigo}`}
                              onClick={() => handleCopyLink(v.codigo)}
                              className="np p-1 rounded text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Copiar link direto para o formando"
                            >
                              {copiedLinkKey === v.codigo ? (
                                <Check className="w-3 h-3 text-emerald-600" strokeWidth={2.2} />
                              ) : (
                                <Link2 className="w-3 h-3" strokeWidth={1.8} />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-2.5 py-2.5 align-middle tabular-nums text-slate-600 whitespace-nowrap">
                        <div>{formatDatePt(v.data)}</div>
                        <div className="text-[11px] text-slate-400">{v.hora || '—'}</div>
                      </td>
                      <td className="px-2.5 py-2.5 align-middle text-slate-700 max-w-[165px]">
                        <span className="line-clamp-2">{v.escola || '—'}</span>
                      </td>
                      <td className="px-2.5 py-2.5 align-middle font-medium text-slate-900">
                        {v.formando || '—'}
                      </td>
                      <td className="px-2.5 py-2.5 align-middle">
                        <TurmaBadge turma={v.turma} />
                      </td>
                      <td className="px-2.5 py-2.5 align-middle">
                        <EstadoBadge estado={v.estado} />
                      </td>
                      <td className="px-2.5 py-2.5 align-middle">
                        <RatingBadge rating={v.rating} />
                      </td>
                      <td className="np px-2.5 py-2.5 align-middle text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          {v.feedback && (
                            <button
                              type="button"
                              aria-label={`Ver feedback da visita ${v.codigo}`}
                              onClick={() => setFeedbackModal(v)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                              title="Ler feedback completo"
                            >
                              <MessageSquareText className="w-3.5 h-3.5" strokeWidth={1.8} />
                            </button>
                          )}
                          <button
                            type="button"
                            aria-label={`Eliminar visita ${v.codigo}`}
                            onClick={() =>
                              setConfirmTarget({
                                type: 'visita',
                                codigo: v.codigo,
                                formando: v.formando,
                              })
                            }
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                            title="Eliminar visita"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.8} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Feedback Reader Modal */}
      {feedbackModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-xl animate-fade-up">
            <div className="flex items-start justify-between gap-3 mb-3">
              <div>
                <span className="font-mono text-xs font-semibold text-blue-700">
                  {feedbackModal.codigo}
                </span>
                <h2
                  id="feedback-modal-title"
                  className="font-display text-lg font-bold text-slate-900 mt-0.5"
                >
                  {feedbackModal.formando}
                </h2>
                <p className="text-xs text-slate-500">
                  {feedbackModal.escola} · {formatDatePt(feedbackModal.data)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar feedback"
                onClick={() => setFeedbackModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2} />
              </button>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {feedbackModal.feedback}
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
              <RatingBadge rating={feedbackModal.rating} />
              <span>{feedbackModal.data_av}</span>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmTarget !== null}
        title={confirmTarget?.type === 'turma' ? 'Apagar Turma' : 'Eliminar Visita'}
        message={
          confirmTarget?.type === 'turma'
            ? `Apagar a turma "${confirmTarget.nome}"? As visitas associadas mantêm o histórico.`
            : `Eliminar a visita ${confirmTarget?.codigo ?? ''} (${confirmTarget?.formando ?? ''})?`
        }
        confirmLabel="Eliminar"
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmTarget(null)}
        busy={deleting}
      />
    </div>
  );
}

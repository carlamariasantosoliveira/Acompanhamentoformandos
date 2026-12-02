import { CheckCircle2, Clock } from 'lucide-react';
import type { EstadoVisita, RatingVisita } from '../types';

export function EstadoBadge({
  estado,
  compact = false,
}: {
  estado: EstadoVisita;
  compact?: boolean;
}) {
  if (estado === 'Comprovado') {
    return (
      <span
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap"
        title="Comprovado"
      >
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" strokeWidth={2} />
        {!compact && <span>Comprovado</span>}
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap"
      title="Pendente"
    >
      <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" strokeWidth={2} />
      {!compact && <span>Pendente</span>}
    </span>
  );
}

export function RatingBadge({ rating }: { rating: RatingVisita }) {
  if (!rating) {
    return <span className="text-slate-400 text-xs">—</span>;
  }

  const classes: Record<Exclude<RatingVisita, ''>, string> = {
    Excelente: 'text-emerald-700 bg-emerald-50 border-emerald-200',
    'Muito Bom': 'text-blue-700 bg-blue-50 border-blue-200',
    Bom: 'text-slate-700 bg-slate-100 border-slate-200',
    Suficiente: 'text-amber-700 bg-amber-50 border-amber-200',
    Insuficiente: 'text-rose-700 bg-rose-50 border-rose-200',
  };

  return (
    <span
      className={`inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold border whitespace-nowrap ${classes[rating]}`}
    >
      {rating}
    </span>
  );
}

export function TurmaBadge({ turma }: { turma: string }) {
  if (!turma) {
    return <span className="text-slate-400 text-xs">—</span>;
  }
  return (
    <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
      {turma}
    </span>
  );
}

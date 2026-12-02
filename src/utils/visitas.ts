import type {
  FormandoSummary,
  RatingVisita,
  Turma,
  Visita,
  VisitaFilter,
  VisitaStats,
} from '../types';

export const RATINGS_ORDER: Exclude<RatingVisita, ''>[] = [
  'Excelente',
  'Muito Bom',
  'Bom',
  'Suficiente',
  'Insuficiente',
];

export const MESES_PT = [
  { value: '01', label: 'Janeiro' },
  { value: '02', label: 'Fevereiro' },
  { value: '03', label: 'Março' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Maio' },
  { value: '06', label: 'Junho' },
  { value: '07', label: 'Julho' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
] as const;

export const CODIGO_REGEX = /^VIS-[A-Z0-9]{4}$/;
export const DATA_REGEX = /^\d{4}-\d{2}-\d{2}$/;
export const HORA_REGEX = /^\d{2}:\d{2}$/;

export function formatDatePt(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function generateVisitCode(existingCodes: Set<string> = new Set()): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = 'VIS-';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!existingCodes.has(code)) {
      return code;
    }
  }
  return `VIS-${Date.now().toString(36).toUpperCase().slice(-4)}`;
}

export function sortVisitasByCreatedDesc(visitas: Visita[]): Visita[] {
  return [...visitas].sort((a, b) => (a.created_at < b.created_at ? 1 : a.created_at > b.created_at ? -1 : 0));
}

export function sortVisitasByDataDesc(visitas: Visita[]): Visita[] {
  return [...visitas].sort((a, b) => {
    if (a.data !== b.data) return a.data < b.data ? 1 : -1;
    return a.hora < b.hora ? 1 : a.hora > b.hora ? -1 : 0;
  });
}

export function filterVisitas(visitas: Visita[], filter: VisitaFilter): Visita[] {
  return visitas.filter((x) => {
    if (!x.data) return false;
    const parts = x.data.split('-');
    if (filter.ano && parts[0] !== filter.ano) return false;
    if (filter.mes && parts[1] !== filter.mes) return false;
    if (filter.turma && x.turma !== filter.turma) return false;
    return true;
  });
}

export function extractYears(visitas: Visita[]): string[] {
  const years = new Set<string>();
  for (const v of visitas) {
    if (v.data) {
      const y = v.data.split('-')[0];
      if (y) years.add(y);
    }
  }
  return Array.from(years).sort();
}

export function computeStats(visitas: Visita[]): VisitaStats {
  const formandos = new Set<string>();
  const ratingCounts: Record<Exclude<RatingVisita, ''>, number> = {
    Excelente: 0,
    'Muito Bom': 0,
    Bom: 0,
    Suficiente: 0,
    Insuficiente: 0,
  };

  let comprovadas = 0;
  let ratingTotal = 0;

  for (const v of visitas) {
    if (v.formando) formandos.add(v.formando);
    if (v.estado === 'Comprovado') comprovadas += 1;
    if (v.rating && v.rating in ratingCounts) {
      ratingCounts[v.rating as Exclude<RatingVisita, ''>] += 1;
      ratingTotal += 1;
    }
  }

  const total = visitas.length;
  return {
    total,
    comprovadas,
    pendentes: total - comprovadas,
    formandosCount: formandos.size,
    totalHoras: total * 1.5,
    horasComprovadas: comprovadas * 1.5,
    ratingCounts,
    ratingTotal,
  };
}

export function computeFormandoSummaries(visitas: Visita[]): FormandoSummary[] {
  const byName = new Map<string, { total: number; comprovadas: number }>();
  for (const v of visitas) {
    if (!v.formando) continue;
    const current = byName.get(v.formando) ?? { total: 0, comprovadas: 0 };
    current.total += 1;
    if (v.estado === 'Comprovado') current.comprovadas += 1;
    byName.set(v.formando, current);
  }
  return Array.from(byName.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'pt'))
    .map(([nome, counts]) => ({
      nome,
      total: counts.total,
      comprovadas: counts.comprovadas,
    }));
}

export function buildCsvContent(visitas: Visita[]): string {
  const cols = [
    'Data',
    'Hora',
    'Escola',
    'Formando',
    'Turma',
    'Estado',
    'Classificacao',
    'Feedback',
    'Data Avaliacao',
  ];
  const rows: string[][] = [cols];
  for (const x of visitas) {
    const vals = [
      x.data,
      x.hora,
      x.escola,
      x.formando,
      x.turma,
      x.estado,
      x.rating,
      x.feedback,
      x.data_av,
    ];
    rows.push(vals.map((c) => `"${(c || '').replace(/"/g, '""')}"`));
  }
  return `\ufeff${rows.map((r) => r.join(',')).join('\n')}`;
}

export async function sha256Hex(input: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const hashBuffer = await globalThis.crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function sanitizeField(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function validateVisitaForBlueprint(v: Visita): string | null {
  if (!v.id || v.id.length > 128) return 'ID inválido.';
  if (!CODIGO_REGEX.test(v.codigo)) return 'Código inválido.';
  if (!v.escola || v.escola.length > 200) return 'Escola inválida.';
  if (!v.formando || v.formando.length > 150) return 'Formando inválido.';
  if (v.turma.length > 100) return 'Turma inválida.';
  if (!DATA_REGEX.test(v.data)) return 'Data inválida.';
  if (!HORA_REGEX.test(v.hora)) return 'Hora inválida.';
  if (v.estado !== 'Pendente' && v.estado !== 'Comprovado') return 'Estado inválido.';
  if (v.estado === 'Pendente' && v.rating !== '') return 'Visita pendente não pode ter classificação.';
  if (v.estado === 'Comprovado' && !RATINGS_ORDER.includes(v.rating as Exclude<RatingVisita, ''>)) {
    return 'Classificação inválida.';
  }
  if (v.feedback.length > 2000) return 'Feedback excede 2000 caracteres.';
  if (v.data_av.length > 40) return 'Data de avaliação inválida.';
  if (!v.created_at || v.created_at.length > 64) return 'created_at inválido.';
  return null;
}

export function validateTurmaForBlueprint(t: Turma): string | null {
  if (!Number.isInteger(t.id) || t.id < 1) return 'ID da turma inválido.';
  if (!t.nome || t.nome.length > 100) return 'Nome da turma inválido.';
  if (!t.created_at || t.created_at.length > 64) return 'created_at da turma inválido.';
  return null;
}

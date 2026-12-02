export type Role = 'formador' | 'formando' | 'camara';

export type AuthRole = 'formador' | 'camara';

export type EstadoVisita = 'Pendente' | 'Comprovado';

export type RatingVisita =
  | ''
  | 'Excelente'
  | 'Muito Bom'
  | 'Bom'
  | 'Suficiente'
  | 'Insuficiente';

export interface Visita {
  id: string;
  codigo: string;
  escola: string;
  formando: string;
  data: string;
  hora: string;
  estado: EstadoVisita;
  rating: RatingVisita;
  feedback: string;
  data_av: string;
  created_at: string;
  turma: string;
}

export interface Turma {
  id: number;
  nome: string;
  created_at: string;
}

export interface UtilizadorDoc {
  id: number;
  role: AuthRole;
  passwordHash: string;
}

export interface VisitaFilter {
  mes: string;
  ano: string;
  turma: string;
}

export interface VisitaStats {
  total: number;
  comprovadas: number;
  pendentes: number;
  formandosCount: number;
  totalHoras: number;
  horasComprovadas: number;
  ratingCounts: Record<Exclude<RatingVisita, ''>, number>;
  ratingTotal: number;
}

export interface FormandoSummary {
  nome: string;
  total: number;
  comprovadas: number;
}

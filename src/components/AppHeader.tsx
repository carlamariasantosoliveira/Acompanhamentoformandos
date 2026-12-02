import { BookOpenCheck, LogOut } from 'lucide-react';
import type { Role } from '../types';

interface AppHeaderProps {
  role: Role;
  onLogout: () => void;
}

export function AppHeader({ role, onLogout }: AppHeaderProps) {
  const roleLabel: Record<Role, string> = {
    formador: 'Área do Formador',
    formando: 'Área do Formando',
    camara: 'Área do Coordenador',
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-4 h-4" strokeWidth={1.9} />
          </div>
          <span className="font-display text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
            Acompanhamento aos Formandos
          </span>
        </div>

        {/* Zone 2: Contextual Workspace Label */}
        <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap shrink-0">
          <span className="font-medium text-slate-700">{roleLabel[role]}</span>
          <span aria-hidden="true">·</span>
          <span>IA na Prática Educativa</span>
        </div>

        {/* Zone 3: Single Primary Exit Action */}
        <button
          type="button"
          onClick={onLogout}
          className="np inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <LogOut className="w-3.5 h-3.5" strokeWidth={2} />
          <span>Sair</span>
        </button>
      </div>
    </header>
  );
}

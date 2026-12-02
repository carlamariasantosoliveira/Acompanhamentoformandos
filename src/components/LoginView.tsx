import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BarChart3,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  UserCheck,
} from 'lucide-react';
import backdropImg from '../assets/images/editorial_cobalt_backdrop_1795238760786.jpg';
import { verifyRolePassword } from '../firebase/repository';
import type { Role } from '../types';

interface LoginViewProps {
  onLoginSuccess: (role: Role) => void;
}

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [selectedRole, setSelectedRole] = useState<Role>('formador');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [checking, setChecking] = useState(false);

  const notes: Record<Role, string> = {
    formador: 'Acesso reservado ao formador mediante palavra-passe.',
    formando: 'Acesso direto para validação e avaliação da visita por código.',
    camara: 'Acesso reservado à coordenação mediante palavra-passe.',
  };

  function handleRoleChange(role: Role) {
    setSelectedRole(role);
    setPassword('');
    setShowPassword(false);
    setErrorMsg('');
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (selectedRole === 'formando') {
      onLoginSuccess('formando');
      return;
    }

    setChecking(true);
    setErrorMsg('');
    try {
      const ok = await verifyRolePassword(selectedRole, password);
      if (!ok) {
        setErrorMsg('Palavra-passe incorreta.');
        setChecking(false);
        return;
      }
      setChecking(false);
      onLoginSuccess(selectedRole);
    } catch {
      setErrorMsg('Erro de ligação. Tente novamente.');
      setChecking(false);
    }
  }

  const tabs: { role: Role; label: string; Icon: typeof GraduationCap }[] = [
    { role: 'formador', label: 'Formador', Icon: UserCheck },
    { role: 'formando', label: 'Formando', Icon: GraduationCap },
    { role: 'camara', label: 'Coordenador', Icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        {/* Left Editorial Showcase Column */}
        <div className="lg:col-span-7 bg-slate-900 text-white p-7 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <img
            src={backdropImg}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover opacity-35 pointer-events-none select-none"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-900/75 to-slate-900/65 pointer-events-none"
          />

          <div className="relative z-10">
            <div className="inline-block bg-white rounded-xl px-4 py-2.5 shadow-sm mb-7">
              <img
                src={`${import.meta.env.BASE_URL}logo-ia.jpg`}
                alt="Logo IA na Educação"
                referrerPolicy="no-referrer"
                className="block w-full max-w-[300px] h-auto"
              />
            </div>

            <p className="text-xs font-medium tracking-wide text-blue-200 mb-2">
              Formação Contínua · Inteligência Artificial na Educação
            </p>
            <h1 className="font-display text-3xl sm:text-[2.25rem] font-bold text-white leading-[1.15] text-balance mb-4">
              Acompanhamento aos Formandos
            </h1>
            <p className="text-sm sm:text-[15px] text-slate-300 leading-relaxed max-w-lg">
              O objetivo é apoiar, orientar e ajudar o formando na implementação de atividades
              planeadas em sala de aula com recurso a{' '}
              <strong className="text-white font-semibold">Inteligência Artificial</strong>.
            </p>
          </div>

          <div className="relative z-10 mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-300">
            <div>
              <div className="font-semibold text-white mb-0.5">01. Registo</div>
              <div>Emissão de códigos únicos por turma e escola</div>
            </div>
            <div>
              <div className="font-semibold text-white mb-0.5">02. Comprovação</div>
              <div>Avaliação da sessão e comprovativo digital</div>
            </div>
            <div>
              <div className="font-semibold text-white mb-0.5">03. Análise</div>
              <div>Indicadores de horas e relatórios individuais</div>
            </div>
          </div>
        </div>

        {/* Right Authentication Column */}
        <div className="lg:col-span-5 p-7 sm:p-10 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h2 className="font-display text-xl font-bold text-slate-900 mb-1">
              Entrar na plataforma
            </h2>
            <p className="text-xs text-slate-500">
              Selecione o seu perfil de acesso para continuar.
            </p>
          </div>

          {/* Segmented Role Tabs */}
          <div
            className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl mb-6 border border-slate-200/80"
            role="tablist"
            aria-label="Selecionar perfil"
          >
            {tabs.map(({ role, label, Icon }) => {
              const active = selectedRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleRoleChange(role)}
                  className={`flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={2} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {selectedRole !== 'formando' ? (
              <div>
                <label
                  htmlFor="lpass"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Palavra-passe
                </label>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    strokeWidth={1.8}
                  />
                  <input
                    id="lpass"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Introduza a palavra-passe"
                    autoComplete="current-password"
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-lg bg-white text-slate-900 text-sm outline-none transition-all focus:border-blue-700 focus:ring-2 focus:ring-blue-700/15"
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" strokeWidth={1.8} />
                    ) : (
                      <Eye className="w-4 h-4" strokeWidth={1.8} />
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-xs text-slate-600 leading-relaxed">
                Tenha à mão o código único (<span className="font-mono font-semibold text-slate-900">VIS-XXXX</span>) entregue pelo formador para validar e avaliar a sua sessão.
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="bg-rose-50 text-rose-700 border border-rose-200 rounded-lg px-3.5 py-2.5 text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={checking}
              className="w-full py-2.5 px-4 rounded-lg text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 active:bg-blue-900 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
            >
              <span>{checking ? 'A verificar...' : 'Entrar'}</span>
              {!checking && <ArrowRight className="w-4 h-4" strokeWidth={2} />}
            </button>

            <p className="text-[11px] text-slate-500 text-center pt-1">
              {notes[selectedRole]}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}

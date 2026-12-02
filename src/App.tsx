import { useEffect, useState } from 'react';
import { AppHeader } from './components/AppHeader';
import { CoordenadorPage } from './components/CoordenadorPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FormadorPage } from './components/FormadorPage';
import { FormandoPage } from './components/FormandoPage';
import { LoginView } from './components/LoginView';
import {
  ensureMigratedFromSql,
  subscribeTurmas,
  subscribeVisitas,
} from './firebase/repository';
import type { Role, Turma, Visita } from './types';

function readInitialCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const raw = new URLSearchParams(window.location.search).get('codigo');
  return raw ? raw.trim().toUpperCase() : '';
}

function clearCodeFromUrl(): void {
  if (typeof window === 'undefined') return;
  const params = new URLSearchParams(window.location.search);
  if (params.has('codigo')) {
    params.delete('codigo');
    const nextSearch = params.toString();
    const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
    window.history.replaceState({}, '', nextUrl);
  }
}

function AppContent() {
  const [initialCode, setInitialCode] = useState<string>(() => readInitialCodeFromUrl());
  const [initializing, setInitializing] = useState(true);
  const [activeRole, setActiveRole] = useState<Role | null>(() =>
    readInitialCodeFromUrl() ? 'formando' : null
  );
  const [visitas, setVisitas] = useState<Visita[]>([]);
  const [turmas, setTurmas] = useState<Turma[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  useEffect(() => {
    let active = true;
    ensureMigratedFromSql()
      .catch((err) => {
        console.error('Migration check failed:', err);
      })
      .finally(() => {
        if (active) setInitializing(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (activeRole !== 'formador' && activeRole !== 'camara') {
      setVisitas([]);
      setTurmas([]);
      setDataLoading(false);
      return;
    }

    setDataLoading(true);
    let visitasReady = false;
    let turmasReady = false;

    const markReady = () => {
      if (visitasReady && turmasReady) {
        setDataLoading(false);
      }
    };

    const unsubVisitas = subscribeVisitas(
      (data) => {
        setVisitas(data);
        visitasReady = true;
        markReady();
      },
      (err) => setFatalError(err)
    );

    const unsubTurmas = subscribeTurmas(
      (data) => {
        setTurmas(data);
        turmasReady = true;
        markReady();
      },
      (err) => setFatalError(err)
    );

    return () => {
      unsubVisitas();
      unsubTurmas();
    };
  }, [activeRole]);

  function handleLogout() {
    clearCodeFromUrl();
    setInitialCode('');
    setActiveRole(null);
  }

  if (initializing) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-700 rounded-full animate-spin" />
        <span className="text-xs font-medium text-slate-500">A ligar à plataforma...</span>
      </div>
    );
  }

  if (!activeRole) {
    return <LoginView onLoginSuccess={(role) => setActiveRole(role)} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 relative z-10">
      <AppHeader role={activeRole} onLogout={handleLogout} />
      <main className="max-w-[1280px] mx-auto px-4 sm:px-6 py-7 relative z-10">
        {activeRole === 'formador' && (
          <FormadorPage visitas={visitas} turmas={turmas} loading={dataLoading} />
        )}
        {activeRole === 'formando' && <FormandoPage initialCode={initialCode} />}
        {activeRole === 'camara' && (
          <CoordenadorPage visitas={visitas} turmas={turmas} loading={dataLoading} />
        )}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

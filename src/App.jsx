import { useEffect, useState } from 'react';
import { BookOpen, CalendarDays, Dumbbell, Home as HomeIcon, TrendingUp, User, Utensils } from 'lucide-react';
import { AppProvider, useApp } from './store.jsx';
import { TimerProvider } from './components/RestTimer.jsx';
import { Spinner } from './components/ui.jsx';
import { DEMO } from './lib/backend.js';
import AuthPage from './pages/AuthPage.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Home from './pages/Home.jsx';
import Program from './pages/Program.jsx';
import Library from './pages/Library.jsx';
import Nutrition from './pages/Nutrition.jsx';
import Progress from './pages/Progress.jsx';
import Profile from './pages/Profile.jsx';

const TABS = [
  { id: 'home', label: 'Accueil', icon: HomeIcon },
  { id: 'program', label: 'Programme', icon: CalendarDays },
  { id: 'nutrition', label: 'Nutrition', icon: Utensils },
  { id: 'progress', label: 'Suivi', icon: TrendingUp },
  { id: 'library', label: 'Exercices', icon: BookOpen },
];

export default function App() {
  return (
    <AppProvider>
      <TimerProvider>
        <Shell />
      </TimerProvider>
    </AppProvider>
  );
}

function Shell() {
  const { user, data, error } = useApp();
  const [tab, setTab] = useState(() => {
    try { return sessionStorage.getItem('ml_tab') || 'home'; } catch { return 'home'; }
  });
  const [nav, setNav] = useState({}); // paramètres de navigation (ex. séance à ouvrir)

  useEffect(() => { try { sessionStorage.setItem('ml_tab', tab); } catch { /* ignore */ } }, [tab]);

  const go = (id, params = {}) => { setTab(id); setNav(params); window.scrollTo({ top: 0 }); };

  if (user === undefined || (user && !data)) {
    return <div className="grid min-h-screen place-items-center text-lime-400"><Spinner className="h-8 w-8" /></div>;
  }
  if (!user) return <AuthPage />;
  if (!data.profile || !data.goal) return <Onboarding />;

  const pages = {
    home: <Home go={go} />,
    program: <Program go={go} nav={nav} />,
    nutrition: <Nutrition nav={nav} />,
    progress: <Progress />,
    library: <Library />,
    profile: <Profile go={go} />,
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-white/5 bg-black/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <button onClick={() => go('home')} className="flex shrink-0 items-center gap-2.5" aria-label="Accueil">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime-400 text-black"><Dumbbell className="h-5 w-5" /></span>
            <span className="font-display text-xl font-bold uppercase tracking-wide">Mass<span className="text-lime-400">Lab</span></span>
          </button>
          <nav className="mx-auto hidden items-center gap-1 lg:flex" aria-label="Navigation principale">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${tab === t.id ? 'bg-lime-400 text-black' : 'text-gray-400 hover:bg-white/5 hover:text-white'}`}>
                <t.icon className="h-4 w-4" />{t.label}
              </button>
            ))}
          </nav>
          <button onClick={() => go('profile')} aria-label="Mon profil"
            className={`ml-auto flex min-h-[44px] items-center gap-2 rounded-xl px-2.5 lg:ml-0 ${tab === 'profile' ? 'bg-white/10' : 'hover:bg-white/5'}`}>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-gradient-to-br from-lime-400 to-emerald-500 text-sm font-bold text-black">
              {(data.profile.name || user.name || '?').charAt(0).toUpperCase()}
            </span>
            <User className="hidden h-4 w-4 text-gray-500 sm:block" />
          </button>
        </div>
        {DEMO && <p className="bg-orange-500/15 py-1 text-center text-[11px] text-orange-200">Mode démo : compte et données enregistrés uniquement sur cet appareil.</p>}
        {error && <p className="bg-red-500/15 py-1 text-center text-[11px] text-red-200">{error}</p>}
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 lg:pb-16" key={tab}>
        <div className="fade-in">{pages[tab] || pages.home}</div>
      </main>

      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-black/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden" aria-label="Navigation mobile">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => go(t.id)} aria-current={tab === t.id ? 'page' : undefined}
            className={`flex min-h-[60px] flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-semibold ${tab === t.id ? 'text-lime-400' : 'text-gray-500'}`}>
            <t.icon className="h-5 w-5" />{t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

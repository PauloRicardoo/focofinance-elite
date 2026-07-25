// src/App.tsx
// ============================================================================
// VERSÃO ELITE V18.0 — O CORAÇÃO DO SISTEMA (SOLDAGEM COMPLETA)
// INTEGRANDO: TEMAS, SONS, FUNDOS DINÂMICOS E REALTIME DE CASAL
// ============================================================================

import { useEffect, useState, useRef } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Loader2, Sparkles } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { LocalNotifications } from '@capacitor/local-notifications';
import { PushNotifications } from '@capacitor/push-notifications';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '@/core/services/firebase';

// --- STORE & LOGIC ---
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useNoteStore } from '@/features/notes/store/useNoteStore';
import { useNotificationEngine } from '@/hooks/useNotificationEngine';
import { useAutoSeed } from '@/hooks/useAutoSeed';
import { Onboarding, useOnboarding } from '@/components/Onboarding';
import { playSound } from '@/lib/sounds'; // ✅ Fio de Som Conectado

// --- THEME & UI ENGINE ---
import { THEMES } from '@/core/constants/themes'; // ✅ Lista de Temas de Elite
import { getThemeColors } from './core/constants/themes';
import { AppLayout } from '@/components/layout/AppLayout';
import { AppBackground } from '@/components/layout/AppBackground'; // ✅ Fio de Fundo Conectado
import { SplashScreenVideo } from '@/components/ui/SplashScreenVideo'; // ✅ Vídeo de Abertura

// --- PAGES ---
import HomePage from '@/features/home/HomePage';
import DebtsPage from '@/features/debts/DebtsPage';
import IncomePage from '@/features/income/IncomePage';
import CalendarPage from '@/features/calendar/CalendarPage';
import AchievementsPage from '@/features/achievements/AchievementsPage';
import SettingsPage from '@/features/settings/SettingsPage';
import ReportsPage from '@/features/reports/ReportsPage';
import YearlyOverviewPage from '@/features/yearly-overview/YearlyOverviewPage';
import CouplePage from '@/features/couple/CouplePage';
import FixedExpensesPage from '@/features/fixed-expenses/FixedExpensesPage';
import SavingsPage from '@/features/savings/SavingsPage';
import { PromotionsPage } from '@/features/Promotions/PromotionsPage';
import CoupleModeSettings from '@/components/CoupleModeSettings';
import TasksPage from '@/pages/TasksPage';
import NotesPage from '@/pages/NotesPage';
import NotFound from '@/pages/NotFound';

const queryClient = new QueryClient();

// ============================================================================
// 📱 UTILITÁRIOS NATIVOS
// ============================================================================
const isNativePlatform = () => {
  try { return Capacitor.getPlatform() !== 'web'; } catch { return false; }
};

function AndroidBackButton() {
  const navigate = useNavigate();
  const location = useLocation();
  const handlerRef = useRef<any>(null);

  useEffect(() => {
    if (!isNativePlatform()) return;
    const attach = async () => {
      const h = await CapApp.addListener('backButton', ({ canGoBack }) => {
        if (location.pathname === '/') { CapApp.exitApp(); return; }
        if (canGoBack) window.history.back();
        else navigate('/', { replace: true });
      });
      handlerRef.current = h;
    };
    attach();
    return () => handlerRef.current?.remove?.();
  }, [location.pathname, navigate]);
  return null;
}

// ============================================================================
// 🎨 MOTOR DE TEMAS (RECONSTRUÇÃO DE ELITE)
// ============================================================================
function ThemeInitializer() {
  const { settings } = useFinanceStore();

  useEffect(() => {
    const root = document.documentElement;
    const themeId = settings.theme;
    const theme = THEMES.find((t) => t.id === themeId);

    // ✅ Ligar Fios: Reset de Classes para evitar conflito
    root.classList.remove('light', 'dark');
    THEMES.forEach(t => root.classList.remove(`theme-${t.id}`));

    // ✅ Ligar Fios: Aplicação de Tema e Modo (Dark/Light)
    const isLight = themeId === 'light' || themeId === 'floral';
    root.classList.add(isLight ? 'light' : 'dark');
    if (themeId !== 'light' && themeId !== 'dark') {
      root.classList.add(`theme-${themeId}`);
    }

    // ✅ Ligar Fios: Injeção de Cores Dinâmicas
    const colors = getThemeColors(themeId);
    Object.entries(colors).forEach(([k, v]) => {
      root.style.setProperty(`--${k}`, String(v));
    });

    // ✅ Ligar Fios: Variável de Padrão CSS para o motor de Background
    if (theme?.bgImage) {
      root.style.setProperty('--theme-pattern', `url('${theme.bgImage}')`);
    } else {
      root.style.setProperty('--theme-pattern', 'none');
    }

    console.log(`[EliteEngine] Fios ligados para tema: ${themeId}`);
  }, [settings.theme]);

  return null;
}

function LoadingScreen() {
  return (
    <div className="fixed inset-0 flex flex-col items-center justify-center bg-zinc-950 z-[9999]">
      <div className="relative">
        <Loader2 className="w-16 h-16 animate-spin text-primary opacity-20" strokeWidth={1} />
        <div className="absolute inset-0 flex items-center justify-center">
          <Sparkles className="text-primary animate-pulse" size={32} />
        </div>
      </div>
      <p className="mt-4 text-[10px] font-black text-primary uppercase tracking-[0.4em] animate-pulse">Carregando Sistema</p>
    </div>
  );
}

// ============================================================================
// 🚀 CONTEÚDO PRINCIPAL (APP CONTENT)
// ============================================================================
function AppContent() {
  const { isLoading } = useAutoSeed();
  const { shouldShow, completeOnboarding } = useOnboarding();
  const { initAuth, settings } = useFinanceStore();
  const { activeGroupId, listenToGroup } = useCoupleStore();
  const { syncCoupleNotes } = useNoteStore();
  
  // Controle do Splash e Vídeo
  const [showSplash, setShowSplash] = useState(true);

  useNotificationEngine();

  // 1. Inicializar Autenticação
  useEffect(() => { initAuth(); }, [initAuth]);

  // 2. Monitorar Mudança de Estado de Auth
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      if (user) {
        useFinanceStore.getState().updateUser({ id: user.uid });
      }
    });
    return () => unsub();
  }, []);

  // 3. ✅ Fio de Som: Tocar som ao mudar de aba (opcional/elite)
  const location = useLocation();
  useEffect(() => {
    if (!showSplash) playSound('tab_change');
  }, [location.pathname, showSplash]);

  // 4. Sincronização Realtime de Casal
  useEffect(() => {
    if (!activeGroupId) return;
    const unsub = listenToGroup();
    const unsubNotes = syncCoupleNotes(activeGroupId);
    return () => { unsub?.(); unsubNotes(); };
  }, [activeGroupId, listenToGroup, syncCoupleNotes]);

  // ======================================================
  // 5. NOVA ORDEM DE CARREGAMENTO (VÍDEO -> LOAD -> APP)
  // ======================================================
  
  // Mostra o vídeo primeiro. Quando acabar, o onFinish muda o showSplash para false
  if (showSplash) {
    return <SplashScreenVideo onFinish={() => setShowSplash(false)} />;
  }

  // Se o vídeo já acabou, mas o banco de dados ainda está processando, mostra o Loader
  if (isLoading) {
    return <LoadingScreen />;
  }

  return (
    <>
      <AppBackground />
      <ThemeInitializer />
      <AndroidBackButton />

      {shouldShow && <Onboarding onComplete={completeOnboarding} />}

      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/debts" element={<DebtsPage />} />
          <Route path="/income" element={<IncomePage />} />
          <Route path="/savings" element={<SavingsPage />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/couple" element={<CouplePage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/fixed-expenses" element={<FixedExpensesPage />} />
          <Route path="/promotions" element={<PromotionsPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/settings/couple" element={<CoupleModeSettings />} />
          <Route path="/yearly-overview" element={<YearlyOverviewPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/notes" element={<NotesPage />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster 
        position="top-center" 
        richColors 
        expand={false} 
        visibleToasts={1} 
        duration={4000}
      />
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
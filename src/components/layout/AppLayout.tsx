// src/components/layout/AppLayout.tsx
// ============================================================================
// APP LAYOUT ELITE V34.0 - CROSS-PLATFORM EDITION (WEB & MOBILE)
// FOCO: EXPANSÃO TOTAL (SEM LIMITES DE LARGURA) E REMOÇÃO DE ROLAGEM DUPLA
// ============================================================================

import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { HeaderUser } from './HeaderUser';
import { AppBackground } from './AppBackground';
import { LevelUpModal } from '@/components/gamification/LevelUpModal';
import { useNotificationEngine } from '@/hooks/useNotificationEngine';
import { useAchievementEngine } from '@/hooks/useAchievementEngine';
import { GlobalFAB } from './GlobalFAB';
import { toast } from 'sonner';

// Importações para blindar os custos do Firebase
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { db } from '@/core/services/firebase';

export function AppLayout() {
  const location = useLocation();
  const isHome = location.pathname === '/' || location.pathname === '/home';

  useNotificationEngine();
  useAchievementEngine();

  // ============================================================================
  // 🛡️ SENSOR DE REDE E SEGUNDO PLANO
  // ============================================================================
  useEffect(() => {
    const handleOffline = () => {
      toast.error("Você está offline", {
        description: "Modo local ativo. Suas alterações serão salvas.",
        duration: Infinity, 
        id: 'network-alert' 
      });
    };

    const handleOnline = () => {
      toast.dismiss('network-alert'); 
      toast.success("Conexão restabelecida!", {
        description: "Sincronizando dados com a nuvem...",
        duration: 4000,
      });
    };

    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);

    if (!navigator.onLine) {
      handleOffline();
    }

    const handleVisibilityChange = async (isActive: boolean) => {
      try {
        if (isActive) {
          console.log("⚡ App em primeiro plano: Reconectando Firebase...");
          await enableNetwork(db);
        } else {
          console.log("💤 App em segundo plano: Pausando Firebase para economizar custos...");
          await disableNetwork(db);
        }
      } catch (error) {
        console.error("Erro ao alterar estado da rede Firebase:", error);
      }
    };

    let pluginListener: any = null;

    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appStateChange', ({ isActive }) => {
        handleVisibilityChange(isActive);
      }).then(listener => {
        pluginListener = listener;
      });
    } else {
      const webListener = () => handleVisibilityChange(!document.hidden);
      document.addEventListener("visibilitychange", webListener);
      pluginListener = webListener;
    }

    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
      
      if (Capacitor.isNativePlatform() && pluginListener) {
        pluginListener.remove();
      } else if (pluginListener) {
        document.removeEventListener("visibilitychange", pluginListener);
      }
    };
  }, []);

  return (
    // 🔥 CORREÇÃO 1: h-screen e overflow-hidden na raiz impedem a barra dupla do navegador
    <div className="h-screen w-full flex flex-col md:flex-row relative bg-zinc-950 overflow-hidden safe-area-top safe-area-bottom">
      
      <AppBackground />
      <LevelUpModal />

      {/* Container que respeita a largura do menu lateral no PC */}
      <div className="flex-1 flex flex-col h-screen relative z-10 w-full md:pl-24 lg:pl-72 transition-all duration-300">
        
        {/* 🔥 CORREÇÃO 2: Removido o max-w-screen-xl. Agora a largura é 100% fluida (w-full). 
             A barra de rolagem (overflow-y-auto) fica estritamente aqui dentro. */}
        <main className="flex-1 w-full relative flex flex-col overflow-y-auto scrollbar-hide pb-24 md:pb-8 md:pt-8 px-4 md:px-8 xl:px-12">
            
            {!isHome && <HeaderUser />}
            
            {/* O limitador (max-w-[1600px]) garante que em telas ultra-wide não fique bizarro, mas ocupa a tela toda de monitores normais */}
            <div className="flex-1 w-full mt-4 md:mt-0 max-w-[1600px] mx-auto">
               <Outlet />
            </div>
            
        </main>
      </div>

      <GlobalFAB /> 
      <BottomNav />
    </div>
  );
}
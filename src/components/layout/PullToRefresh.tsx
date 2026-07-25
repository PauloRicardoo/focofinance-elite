// src/components/layout/PullToRefresh.tsx
import { useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { getAppLogo } from '@/core/utils/helpers';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface PullToRefreshProps {
  children: ReactNode; 
}

export function PullToRefresh({ children }: PullToRefreshProps) {
  const [startY, setStartY] = useState(0);
  const [currentY, setCurrentY] = useState(0);
  const [isPulling, setIsPulling] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showSplash, setShowSplash] = useState(false);

  const { listenToGroup, refreshMemberProfiles } = useCoupleStore();

  const pullThreshold = 85; 
  const maxPull = 150;

  const onTouchStart = (e: React.TouchEvent) => {
    if (window.scrollY === 0 && !isRefreshing) {
      setStartY(e.touches[0].clientY);
      setIsPulling(true);
    }
  };

  const onTouchMove = (e: React.TouchEvent) => {
    if (!isPulling || isRefreshing) return;
    const y = e.touches[0].clientY;
    const distance = (y - startY) * 0.4;

    if (distance > 0) {
      if (e.cancelable) e.preventDefault();
      setCurrentY(Math.min(distance, maxPull));
    }
  };

  const onTouchEnd = async () => {
    if (!isPulling) return;
    setIsPulling(false);

    if (currentY >= pullThreshold) {
      setIsRefreshing(true);
      setShowSplash(true); 
      
      // ✅ CORREÇÃO: Tenta vibrar, mas ignora se o navegador bloquear (evita erro no log)
      try {
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate(20);
        }
      } catch (e) {
        // Silencia o erro se o gesto não for aceito ainda
      }

      try {
        const stopListen = listenToGroup(); 
        stopListen(); 
        listenToGroup(); 
        await refreshMemberProfiles();
        
        // Mantém a tela de Elite por 1.5s
        await new Promise(resolve => setTimeout(resolve, 1500));
        
        toast.success("Dados Sincronizados!");
      } catch (error) {
        console.error("Refresh error:", error);
        toast.error("Erro na sincronização");
      } finally {
        setShowSplash(false);
        setIsRefreshing(false);
        setCurrentY(0);
      }
    } else {
      setCurrentY(0);
    }
  };

  return (
    <div className="relative w-full h-full min-h-screen" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd}>
      
      {/* INDICADOR VISUAL (A logo girando enquanto você puxa) */}
      <div 
        className="absolute top-0 left-0 w-full flex justify-center items-center z-50 pointer-events-none"
        style={{ height: `${currentY}px`, opacity: currentY / pullThreshold }}
      >
        <div className={cn(
          "p-2 rounded-2xl bg-zinc-900/40 backdrop-blur-xl border border-white/10 shadow-2xl transition-all",
          currentY >= pullThreshold && "scale-110 border-primary/50 shadow-primary/20"
        )}>
          <img 
            src={getAppLogo()} 
            alt="Sync" 
            className={cn("w-8 h-8 object-contain", currentY >= pullThreshold && "animate-bounce")}
            style={{ transform: `rotate(${currentY * 3}deg)` }}
          />
        </div>
      </div>

      {/* TELA DE TRANSIÇÃO PREMIUM (A QUE VOCÊ GOSTOU) */}
      <AnimatePresence>
        {showSplash && (
          <motion.div 
            key="elite-splash-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-zinc-950/90 backdrop-blur-md flex flex-col items-center justify-center"
          >
            <div className="absolute w-64 h-64 bg-primary/20 blur-[100px] rounded-full animate-pulse" />
            
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="relative"
            >
              <img src={getAppLogo()} alt="Foco" className="w-24 h-24 object-contain animate-pulse" />
              <div className="absolute -inset-6 border-2 border-primary/20 rounded-full animate-ping" />
            </motion.div>
            
            <motion.div 
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="mt-10 flex flex-col items-center gap-2"
            >
              <p className="text-[12px] font-black text-white uppercase tracking-[0.4em]">
                Sincronizando Dados
              </p>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.3s]" />
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce [animation-delay:-0.15s]" />
                <div className="w-1.5 h-1.5 bg-primary rounded-full animate-bounce" />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CONTEÚDO DAS PÁGINAS */}
      <div 
        className="w-full h-full transition-transform duration-300 ease-out"
        style={{ transform: `translateY(${currentY}px)` }}
      >
        {children}
      </div>
    </div>
  );
}
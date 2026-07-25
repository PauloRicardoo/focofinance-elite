// src/components/gamification/LevelUpModal.tsx
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { Zap, Trophy, Star, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { playSound } from '@/lib/sounds';

export function LevelUpModal() {
  const { user } = useFinanceStore();
  const [show, setShow] = useState(false);
  const [lastLevel, setLastLevel] = useState(user?.level || 1);

  useEffect(() => {
    // Detecta se o nível atual é maior que o nível que tínhamos guardado
    if (user?.level && user.level > lastLevel) {
      setShow(true);
      setLastLevel(user.level);
      
      // Plim de Elite!
      try { playSound('success'); } catch (e) {}

      // Chuva de Confete
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#22c55e', '#eab308', '#3b82f6']
      });
    }
  }, [user?.level, lastLevel]);

  if (!show) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center px-6">
        {/* Backdrop com desfoque pesado */}
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }} 
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md"
          onClick={() => setShow(false)}
        />

        {/* Card de Level Up */}
        <motion.div
          initial={{ scale: 0.5, opacity: 0, y: 100 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.8, opacity: 0 }}
          className="relative w-full max-w-sm glass-card p-8 border-primary/30 bg-zinc-900/50 text-center overflow-hidden rounded-[40px] shadow-[0_0_50px_rgba(var(--primary),0.2)]"
        >
          {/* Brilho de fundo */}
          <div className="absolute top-[-20%] left-[-20%] w-[140%] h-[140%] bg-[radial-gradient(circle,rgba(var(--primary),0.15)_0%,transparent_70%)] animate-pulse" />

          <div className="relative z-10 space-y-6">
            <div className="flex justify-center">
              <div className="relative">
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                  className="absolute inset-0 bg-primary/20 blur-2xl rounded-full"
                />
                <div className="h-24 w-24 bg-primary rounded-[32px] flex items-center justify-center shadow-2xl shadow-primary/40 relative z-10">
                  <Zap size={48} className="text-black fill-black" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-[10px] font-black uppercase tracking-[0.4em] text-primary">Novo Nível Atingido</h2>
              <h1 className="text-6xl font-black text-white tracking-tighter italic">LÉVEL {user?.level}</h1>
            </div>

            <p className="text-zinc-400 text-xs px-4 font-medium leading-relaxed">
              Você está dominando suas finanças! Seu foco rendeu um novo patamar na jornada.
            </p>

            <div className="flex items-center justify-center gap-4 py-2">
                <div className="flex flex-col items-center">
                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center mb-1 border border-white/10">
                        <Trophy size={18} className="text-amber-500" />
                    </div>
                    <span className="text-[8px] font-black uppercase text-muted-foreground">Troféu</span>
                </div>
                <ChevronRight className="text-zinc-800" size={16} />
                <div className="flex flex-col items-center">
                    <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center mb-1 border border-white/10">
                        <Star size={18} className="text-primary" />
                    </div>
                    <span className="text-[8px] font-black uppercase text-muted-foreground">Bônus XP</span>
                </div>
            </div>

            <Button 
              onClick={() => setShow(false)}
              className="w-full h-14 bg-white text-black font-black uppercase rounded-2xl text-sm shadow-xl hover:bg-primary hover:text-black transition-all"
            >
              CONTINUAR FOCO
            </Button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
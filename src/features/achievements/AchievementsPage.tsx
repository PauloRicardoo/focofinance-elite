// src/features/achievements/AchievementsPage.tsx
import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { MASTER_ACHIEVEMENTS, AchievementCategory } from '@/core/constants/achievements';
import { cn } from '@/lib/utils';
import { 
  Trophy, Lock, ChevronLeft, Star, TrendingUp, Users, Zap, CheckCircle2, Palette
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { playClick } from '@/lib/sounds'; 

export default function AchievementsPage() {
  const navigate = useNavigate();
  const { user } = useFinanceStore();
  
  const unlockedIds = useMemo(() => {
    const ids = user?.achievementsUnlocked || [];
    return new Set(Array.isArray(ids) ? ids : []);
  }, [user]);

  const categories: { id: AchievementCategory; label: string; icon: any }[] = [
    { id: 'geral', label: 'Início', icon: Zap },
    { id: 'dividas', label: 'Disciplina', icon: TrendingUp },
    { id: 'economia', label: 'Riqueza', icon: Star },
    { id: 'casal', label: 'Parceria', icon: Users },
    { id: 'extras', label: 'Jornada', icon: Trophy },
  ];

  const stats = useMemo(() => {
    const total = MASTER_ACHIEVEMENTS.length;
    const unlocked = unlockedIds.size;
    const percentage = Math.round((unlocked / total) * 100);
    return { total, unlocked, percentage };
  }, [unlockedIds]);

  const handleBack = () => {
    playClick();
    navigate(-1);
  };

  return (
    <div className="min-h-screen pb-32 animate-fade-in bg-zinc-950">
      
      {/* HEADER DE ELITE - Alinhado e Centralizado no PC */}
      <header className="px-6 lg:px-12 pt-6 lg:pt-10 pb-4 flex items-center justify-between sticky top-0 bg-zinc-950/80 backdrop-blur-xl z-20 border-b border-white/5 w-full">
        <div className="flex items-center gap-3 w-full max-w-5xl mx-auto justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={handleBack} className="rounded-full bg-white/5 text-white lg:hover:bg-white/10 transition-colors">
              <ChevronLeft size={20} />
            </Button>
            <h1 className="font-display font-black text-xl lg:text-2xl uppercase tracking-tighter italic text-white">Galeria de Troféus</h1>
          </div>
          <div className="flex flex-col items-end">
            <span className="text-[10px] font-black text-primary uppercase tracking-widest">Progresso</span>
            <span className="text-lg lg:text-xl font-black leading-none text-white tabular-nums">{stats.unlocked}/{stats.total}</span>
          </div>
        </div>
      </header>

      {/* Container Central (Limita largura no PC) */}
      <div className="max-w-md lg:max-w-5xl mx-auto w-full pt-6">
        
        {/* CARD DE STATUS DA JORNADA */}
        <div className="px-6 mb-10">
          <div className="glass-card p-6 lg:p-8 border-primary/20 bg-primary/5 relative overflow-hidden rounded-[32px] shadow-lg">
            <div className="relative z-10 flex items-center justify-between mb-4">
              <div>
                <p className="text-[10px] lg:text-xs font-black uppercase text-zinc-400 tracking-widest">Status da Jornada</p>
                <h2 className="text-2xl lg:text-3xl font-black text-white uppercase tracking-tight italic mt-1">
                  {stats.percentage === 100 ? 'Lenda Absoluta' : 'Mestre em Formação'}
                </h2>
              </div>
              <motion.div 
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4 }}
                className="h-12 w-12 lg:h-16 lg:w-16 bg-primary/20 rounded-2xl flex items-center justify-center border border-primary/30 text-primary shadow-[0_0_20px_rgba(var(--primary),0.2)]"
              >
                <Trophy className="w-6 h-6 lg:w-8 lg:h-8" />
              </motion.div>
            </div>
            
            <div className="h-3 lg:h-4 w-full bg-zinc-900 rounded-full overflow-hidden border border-white/5 p-0.5 mt-6">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${stats.percentage}%` }}
                className="h-full bg-gradient-to-r from-primary to-emerald-400 rounded-full shadow-[0_0_10px_rgba(var(--primary),0.4)]"
              />
            </div>
            <p className="text-[9px] lg:text-[10px] font-bold text-zinc-500 mt-2 uppercase text-right tracking-widest">
              {stats.percentage}% Concluído
            </p>
          </div>
        </div>

        {/* LISTA DE CONQUISTAS POR CATEGORIA */}
        <div className="px-6 space-y-10 lg:space-y-14">
          {categories.map((cat) => {
            const catAchievements = MASTER_ACHIEVEMENTS.filter(a => a.category === cat.id);
            if (catAchievements.length === 0) return null;

            return (
              <section key={cat.id} className="space-y-4 lg:space-y-6">
                <div className="flex items-center gap-2 px-1">
                  <cat.icon size={16} className="text-primary lg:w-5 lg:h-5" />
                  <h3 className="text-[11px] lg:text-xs font-black uppercase tracking-[0.3em] text-zinc-500">
                    {cat.label}
                  </h3>
                </div>

                {/* 🔥 MUDANÇA: Grid dinâmico - 2 Mobile, 3 Tablet, 4 PC */}
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 lg:gap-5">
                  {catAchievements.map((ach) => {
                    const isUnlocked = unlockedIds.has(ach.id);
                    const isRare = ach.xpReward >= 500;
                    
                    return (
                      <motion.div
                        key={ach.id}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => playClick()}
                        className={cn(
                          "relative p-4 lg:p-5 rounded-[28px] border transition-all duration-500 overflow-hidden min-h-[160px] lg:min-h-[180px] flex flex-col justify-between group cursor-default",
                          "lg:hover:-translate-y-1 lg:hover:shadow-2xl", // Efeito Desktop
                          isUnlocked 
                            ? "bg-zinc-900 border-primary/30 shadow-[0_10px_20px_rgba(0,0,0,0.2)]" 
                            : "bg-zinc-950/40 border-white/5 grayscale opacity-60"
                        )}
                      >
                        {isUnlocked && (
                          <div className="absolute top-3 right-3 lg:top-4 lg:right-4 text-emerald-500 animate-in zoom-in duration-500">
                            <CheckCircle2 size={16} fill="currentColor" className="text-emerald-500/20" />
                          </div>
                        )}

                        <div className={cn(
                          "w-12 h-12 lg:w-14 lg:h-14 rounded-2xl flex items-center justify-center text-2xl lg:text-3xl mb-3 shadow-inner transition-transform lg:group-hover:scale-110",
                          isUnlocked ? "bg-primary/10 border border-primary/20 text-white" : "bg-zinc-800 text-zinc-600"
                        )}>
                          {isUnlocked ? ach.icon : <Lock size={18} />}
                        </div>

                        <div className="space-y-1 relative z-10">
                          <h4 className={cn(
                            "text-[10px] lg:text-xs font-black uppercase leading-tight tracking-tight",
                            isUnlocked ? "text-white" : "text-zinc-500"
                          )}>
                            {ach.name}
                          </h4>
                          <p className="text-[8px] lg:text-[9px] font-bold text-zinc-600 leading-snug uppercase tracking-tighter">
                            {ach.description}
                          </p>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center gap-1.5 relative z-10">
                          <div className="px-2 py-0.5 lg:px-2.5 lg:py-1 rounded-full bg-white/5 border border-white/5 flex items-center gap-1">
                            <span className="text-[8px] lg:text-[9px] font-black text-primary">+{ach.xpReward} XP</span>
                          </div>
                          
                          {ach.unlocksTheme && (
                            <div className={cn(
                              "px-2 py-0.5 lg:px-2.5 lg:py-1 rounded-full border flex items-center gap-1",
                              isUnlocked ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-zinc-800 border-zinc-700 text-zinc-600"
                            )}>
                              <Palette size={10} />
                              <span className="text-[7px] lg:text-[8px] font-black uppercase">Tema</span>
                            </div>
                          )}
                        </div>
                        
                        {isUnlocked && isRare && (
                          <div className="absolute -bottom-6 -right-6 w-16 h-16 lg:w-24 lg:h-24 bg-primary/20 blur-2xl rounded-full animate-pulse pointer-events-none" />
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
// src/components/layout/HeaderUser.tsx
import { Link } from 'react-router-dom';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Star } from 'lucide-react';

export function HeaderUser() {
  const { user } = useFinanceStore();

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';

  const safeName = (user?.name || 'Usuário').trim();
  const firstName = safeName.split(' ')[0] || 'Usuário';
  const initial = (safeName[0] || 'U').toUpperCase();

  const currentLevel = Number(user?.level) || 1;
  const currentXP = Number(user?.xp) || 0;

  const xpBase = 100;
  const multiplier = 1.5;
  const xpForNextLevel = Math.max(1, Math.floor(xpBase * Math.pow(multiplier, currentLevel - 1)));
  const progress = Math.min((currentXP / xpForNextLevel) * 100, 100);

  const avatarSrc = user?.avatarImage || '';

  return (
    // 🔥 MUDANÇA: Arredondamento e margens ajustadas para o PC não ficar esticado
    <header className="glass-card border-b border-border/50 safe-area-top mb-4 lg:mb-8 lg:rounded-b-[32px] lg:border-x lg:border-white/5 transition-all">
      {/* 🔥 MUDANÇA: Removido o max-w-lg para ele fluir junto com o Dashboard */}
      <div className="w-full px-4 lg:px-8 py-4 lg:py-6">
        <div className="flex items-center justify-between gap-4">

          {/* Avatar + Nome */}
          <div className="flex items-center gap-3 lg:gap-5 min-w-0">
            <Link to="/settings">
              <Avatar className="w-12 h-12 lg:w-16 lg:h-16 border-2 border-primary/20 cursor-pointer hover:border-primary lg:hover:scale-105 transition-all shadow-lg">
                <AvatarImage src={avatarSrc} className="object-cover" />
                <AvatarFallback className="bg-zinc-800 text-primary font-bold lg:text-lg">
                  {initial}
                </AvatarFallback>
              </Avatar>
            </Link>

            <div className="min-w-0">
              <p className="text-xs lg:text-sm text-muted-foreground font-bold uppercase tracking-widest">{greeting},</p>
              <h2 className="font-display font-black text-lg lg:text-2xl text-foreground truncate leading-tight italic">
                {firstName}
              </h2>
            </div>
          </div>

          {/* Level + XP */}
          <div className="flex flex-col items-end gap-1.5 lg:gap-2 shrink-0">
            <div className="flex items-center gap-1.5 lg:gap-2 bg-zinc-900/50 px-3 py-1 rounded-full border border-white/5 shadow-inner">
              <Star className="w-3.5 h-3.5 lg:w-4 lg:h-4 text-yellow-500 fill-yellow-500" />
              <span className="text-xs lg:text-sm font-black text-foreground">
                LV {currentLevel}
              </span>
            </div>

            <div className="w-24 lg:w-32 h-2 lg:h-2.5 bg-zinc-800 rounded-full overflow-hidden border border-white/5 relative">
              <div
                className="h-full bg-gradient-to-r from-primary to-emerald-400 transition-all duration-1000 shadow-[0_0_10px_rgba(var(--primary),0.8)]"
                style={{ width: `${progress}%` }}
              />
            </div>

            <span className="text-[9px] lg:text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              {Math.floor(progress)}% Concluído
            </span>
          </div>

        </div>
      </div>
    </header>
  );
}
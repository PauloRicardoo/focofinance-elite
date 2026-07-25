// src/components/AvatarWithOverlay.tsx
// ============================================================================
// VERSÃO ELITE V5.1 — SISTEMA VISUAL PREMIUM + FALLBACK CORRIGIDO (NENHUM)
// FOCO: PRIORIDADE GOOGLE PHOTO + ANIMAÇÃO DE NÍVEL + OPÇÃO "SEM ÍCONE"
// ============================================================================

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { cn } from '@/lib/utils';
import defaultAvatar from '@/assets/default-avatar.png';
import { 
  Star, Crown, Zap, Heart, Gem, Flame, 
  Trophy, Rocket, BadgeDollarSign, Sparkles,
  ShieldCheck, User as UserIcon, Shield, Medal
} from 'lucide-react';

// ============================================================================
// CONFIGURAÇÕES E TIPAGENS DE ELITE
// ============================================================================

export type OverlayIconType = 
  | 'star' | 'crown' | 'shield' | 'medal' | 'lightning' | 'heart' | 'diamond' 
  | 'fire' | 'trophy' | 'rocket' | 'money' | 'sparkles' | 'none' | '';

interface AvatarWithOverlayProps {
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
  showLevel?: boolean;
  overlayIcon?: OverlayIconType | string;
  animate?: boolean;
}

const sizeClasses = {
  sm: 'w-10 h-10',
  md: 'w-14 h-14',
  lg: 'w-20 h-20',
  xl: 'w-28 h-28',
  '2xl': 'w-40 h-40',
};

const iconContainerSizeClasses = {
  sm: 'w-4 h-4 p-0.5',
  md: 'w-6 h-6 p-1',
  lg: 'w-8 h-8 p-1.5',
  xl: 'w-10 h-10 p-2',
  '2xl': 'w-14 h-14 p-3',
};

const OVERLAY_CONFIG: Record<string, { icon: any, color: string, glow: string }> = {
  star:      { icon: Star,             color: "text-yellow-500 fill-yellow-500", glow: "shadow-yellow-500/50" },
  crown:     { icon: Crown,            color: "text-amber-500 fill-amber-500",   glow: "shadow-amber-500/50" },
  shield:    { icon: Shield,           color: "text-slate-400 fill-slate-400",   glow: "shadow-slate-400/50" },
  medal:     { icon: Medal,            color: "text-yellow-600 fill-yellow-600", glow: "shadow-yellow-600/50" },
  lightning: { icon: Zap,              color: "text-blue-500 fill-blue-500",     glow: "shadow-blue-500/50" },
  heart:     { icon: Heart,            color: "text-red-500 fill-red-500",       glow: "shadow-red-500/50" },
  diamond:   { icon: Gem,              color: "text-cyan-400 fill-cyan-400",     glow: "shadow-cyan-400/50" },
  fire:      { icon: Flame,            color: "text-orange-500 fill-orange-500", glow: "shadow-orange-500/50" },
  trophy:    { icon: Trophy,           color: "text-yellow-400 fill-yellow-400", glow: "shadow-yellow-400/50" },
  rocket:    { icon: Rocket,           color: "text-purple-500 fill-purple-500", glow: "shadow-purple-500/50" },
  money:     { icon: BadgeDollarSign,  color: "text-emerald-500 fill-emerald-500", glow: "shadow-emerald-500/50" },
  sparkles:  { icon: Sparkles,         color: "text-indigo-400 fill-indigo-400", glow: "shadow-indigo-400/50" },
};

/**
 * AvatarWithOverlay - O cartão de visitas do usuário de Elite.
 * Gerencia automaticamente a foto do Google e fallbacks visuais.
 */
export function AvatarWithOverlay({ 
  size = 'md', 
  className,
  showLevel = false,
  overlayIcon,
  animate = true
}: AvatarWithOverlayProps) {
  const { user } = useFinanceStore();
  
  // Estado para tratar erro de carregamento da imagem do Google (ex: link expirado)
  const [imgError, setImgError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Reiniciar erro se a imagem mudar (troca de conta ou upload novo)
  useEffect(() => {
    setImgError(false);
    setIsLoaded(false);
  }, [user.avatarImage]);

  // 🔥 A MÁGICA AQUI: Determinar se deve mostrar o ícone ou não
  const activeIconKey = overlayIcon !== undefined ? overlayIcon : (user.avatarIcon || 'none');
  const showIcon = activeIconKey && activeIconKey !== 'none' && OVERLAY_CONFIG[activeIconKey as string];
  
  const iconConfig = showIcon ? OVERLAY_CONFIG[activeIconKey as string] : null;
  const IconComponent = iconConfig?.icon;

  // Lógica de Foto: Prioriza Google/Upload, se der erro vai pro fallback
  const avatarSource = (!imgError && user.avatarImage) ? user.avatarImage : defaultAvatar;

  return (
    <div className={cn('relative inline-block select-none', className)}>
      
      {/* 1. CONTAINER DA IMAGEM COM ANIMAÇÃO DE BORDA NEON */}
      <motion.div
        initial={false}
        animate={animate ? {
          boxShadow: [
            `0 0 0px rgba(var(--primary), 0)`,
            `0 0 15px rgba(var(--primary), 0.3)`,
            `0 0 0px rgba(var(--primary), 0)`
          ]
        } : {}}
        transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
        className={cn(
          'relative rounded-full p-1 bg-gradient-to-tr from-primary/20 via-transparent to-primary/20 border border-white/5',
          sizeClasses[size]
        )}
      >
        <div className="w-full h-full rounded-full overflow-hidden bg-zinc-900 border border-white/10 relative">
          <AnimatePresence>
            {!isLoaded && (
              <motion.div 
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center bg-zinc-800"
              >
                <UserIcon size={20} className="text-zinc-600 animate-pulse" />
              </motion.div>
            )}
          </AnimatePresence>

          <img
            src={avatarSource}
            alt={user.name}
            onLoad={() => setIsLoaded(true)}
            onError={() => setImgError(true)}
            className={cn(
              'w-full h-full object-cover transition-transform duration-500',
              isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-110'
            )}
          />
        </div>
      </motion.div>
      
      {/* 2. ÍCONE DE SOBREPOSIÇÃO (SÓ RENDERIZA SE NÃO FOR "NENHUM") */}
      {showIcon && IconComponent && (
        <motion.div
          whileHover={{ scale: 1.1, rotate: 5 }}
          className={cn(
            'absolute bottom-0 right-0 rounded-full flex items-center justify-center',
            'bg-zinc-950 border-2 border-zinc-900 shadow-xl z-10', 
            iconConfig.glow,
            iconContainerSizeClasses[size]
          )}
        >
          <IconComponent 
            className={cn(
              'w-full h-full',
              iconConfig.color
            )} 
          />
        </motion.div>
      )}

      {/* 3. BADGE DE NÍVEL (OPCIONAL) */}
      {showLevel && (
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className={cn(
            'absolute -top-1 -right-1 rounded-full flex items-center justify-center',
            'bg-primary text-black font-black shadow-[0_5px_15px_rgba(var(--primary),0.4)] border-2 border-zinc-950',
            size === 'sm' ? 'w-4 h-4 text-[8px]' : 
            size === 'md' ? 'w-6 h-6 text-[10px]' :
            size === 'lg' ? 'w-8 h-8 text-xs' : 
            size === 'xl' ? 'w-10 h-10 text-sm' : 'w-12 h-12 text-base'
          )}
        >
          {user.level}
        </motion.div>
      )}

      {/* 4. INDICADOR DE VERIFICAÇÃO (APENAS SE TIVER GOOGLE) */}
      {!imgError && user.avatarImage?.includes('googleusercontent') && size !== 'sm' && (
        <div className="absolute -left-1 bottom-2 p-1 bg-blue-500 rounded-full border-2 border-zinc-950 shadow-lg">
          <ShieldCheck size={size === 'md' ? 10 : 14} className="text-white" />
        </div>
      )}
    </div>
  );
}
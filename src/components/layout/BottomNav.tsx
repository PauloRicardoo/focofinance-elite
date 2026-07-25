// src/components/layout/BottomNav.tsx
// ============================================================================
// MENU DE NAVEGAÇÃO CROSS-PLATFORM ELITE V33.0
// FOCO: MUTAÇÃO INTELIGENTE (BOTTOM NAV NO MOBILE -> SIDEBAR NO PC)
// ============================================================================

import { NavLink, useLocation } from 'react-router-dom';
import { Home, CreditCard, Wallet, PiggyBank, Calendar, Users, Settings, Target } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { playSound } from '@/lib/sounds';

const navItems = [
  { id: 'home', to: '/', icon: Home, label: 'Início', isFixed: true },
  { id: 'debts', to: '/debts', icon: CreditCard, label: 'Dívidas' },
  { id: 'income', to: '/income', icon: Wallet, label: 'Rendas' },
  { id: 'savings', to: '/savings', icon: PiggyBank, label: 'Guardar' },
  { id: 'calendar', to: '/calendar', icon: Calendar, label: 'Agenda' },
  { id: 'couple', to: '/couple', icon: Users, label: 'Casal', requiresCouple: true },
  { id: 'settings', to: '/settings', icon: Settings, label: 'Config' }
];

export function BottomNav() {
  const location = useLocation();
  const { settings } = useFinanceStore();
  const { activeGroupId, groupData } = useCoupleStore();
  const hasCoupleAccess = Boolean(activeGroupId || groupData?.id);

  const visibleItems = navItems.filter((item) => {
    if (item.isFixed) return true;
    if (item.requiresCouple && !hasCoupleAccess) return false;
    if (!settings?.visibleTabs || settings.visibleTabs.length === 0) return true;
    return settings.visibleTabs.includes(item.id);
  });

  const handleNavClick = () => {
    if (settings?.soundEnabled) playSound('tab_change');
  };

  if (['/login', '/intro', '/welcome'].includes(location.pathname)) return null;

  return (
    <nav className={cn(
      "fixed z-50 transition-all duration-300 border-white/10 bg-black/90 backdrop-blur-md",
      // MOBILE: Rodapé preso embaixo (Bottom Nav)
      "bottom-0 left-0 right-0 h-16 border-t pb-[env(safe-area-inset-bottom)]",
      // TABLET (md): Menu lateral encolhido (Apenas Ícones)
      "md:top-0 md:bottom-0 md:w-24 md:h-screen md:border-t-0 md:border-r md:pb-0 md:flex md:flex-col",
      // PC (lg): Menu lateral expandido (Dashboard Sidebar com textos)
      "lg:w-72"
    )}>
      
      {/* BRANDING: Logo do App (Aparece Apenas no PC/Tablet) */}
      <div className="hidden md:flex items-center justify-center lg:justify-start h-24 px-4 lg:px-8 border-b border-white/5 mb-4 shrink-0">
         <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-black shadow-lg shadow-primary/20">
            <Target className="w-6 h-6" strokeWidth={2.5} />
         </div>
         <span className="hidden lg:block ml-3 font-black text-white text-lg tracking-widest uppercase">
            FocoFinance
         </span>
      </div>

      {/* ÁREA DE LINKS */}
      <div className={cn(
        "flex items-center justify-around h-full",
        // No PC: transforma de linha para coluna
        "md:h-auto md:flex-col md:gap-3 md:px-4 lg:px-6 md:justify-start"
      )}>
        {visibleItems.map((item) => {
          const isActive = location.pathname === item.to;
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={handleNavClick}
              className={cn(
                "flex items-center transition-all duration-200 group relative",
                // MOBILE: Coluna centralizada (Ícone em cima, texto embaixo)
                "flex-col justify-center w-full h-full",
                // PC/TABLET: Linha (Ícone e texto lado a lado) com fundo em hover/active
                "md:flex-row md:w-full md:h-14 md:rounded-2xl md:justify-center lg:justify-start lg:px-5",
                isActive 
                  ? "text-primary md:bg-primary/10" 
                  : "text-zinc-500 hover:text-zinc-300 md:hover:bg-white/5"
              )}
            >
              <Icon className={cn(
                "w-6 h-6 mb-0.5 md:mb-0 transition-transform md:group-hover:scale-110", 
                isActive ? "stroke-[2.5px]" : "stroke-[2px]"
              )} />
              
              <span className={cn(
                "text-[9px] font-bold uppercase tracking-wider",
                // MOBILE: Sempre visível. TABLET: Escondido. PC: Maior e visível na lateral.
                "block md:hidden lg:block lg:ml-4 lg:text-xs"
              )}>
                {item.label}
              </span>

              {/* INDICADOR VISUAL EXCLUSIVO DO PC (Barra lateral esquerda ativa) */}
              {isActive && (
                <div className="hidden md:block absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-r-full shadow-[2px_0_10px_rgba(var(--primary),0.5)]" />
              )}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export default BottomNav;
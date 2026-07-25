// src/components/Onboarding.tsx
// ============================================================================
// ONBOARDING ELITE V28.0 — TAPETE VERMELHO E APRESENTAÇÃO DE RECURSOS
// FOCO: ANIMAÇÕES FLUIDAS + NOVOS RECURSOS (OCR, 360, XP) + MOTOR SONORO
// STATUS: 100% SOLDADO E NENHUM FIO CORTADO
// ============================================================================

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { playSound, playClick } from '@/lib/sounds'; // ✅ Fio de Som Injetado
import { 
  Heart,
  Settings,
  ChevronRight,
  ChevronLeft,
  X,
  Sparkles,
  Camera,
  CalendarDays,
  Trophy,
  Users
} from 'lucide-react';

const ONBOARDING_KEY = 'focofinance_onboarding_completed';

interface OnboardingStep {
  icon: React.ReactNode;
  title: string;
  description: string;
  tip?: string;
}

// ✅ ROTEIRO ATUALIZADO PARA A VERSÃO ELITE
const steps: OnboardingStep[] = [
  {
    icon: <Sparkles className="w-12 h-12 text-primary" strokeWidth={2} />,
    title: 'A Nova Era Financeira 🎉',
    description: 'Bem-vindo ao FocoFinance Elite. Seu painel de controle absoluto para dominar seu dinheiro e alcançar a liberdade.',
    tip: 'Navegue pelas abas para descobrir um novo padrão de gestão.'
  },
  {
    icon: <Camera className="w-12 h-12 text-emerald-500" strokeWidth={2} />,
    title: 'Inteligência Artificial OCR',
    description: 'Chega de digitar! Use o botão central (FAB) para escanear suas notas fiscais com a câmera. A IA extrai os valores para você.',
    tip: 'Basta apontar a câmera para o QR Code ou total da nota.'
  },
  {
    icon: <CalendarDays className="w-12 h-12 text-blue-500" strokeWidth={2} />,
    title: 'Agenda 360º',
    description: 'Aba dedicada para prever o futuro. Dívidas, salários recorrentes e missões do dia unificados em uma única linha do tempo.',
    tip: 'Saiba exatamente quanto vai sobrar no final do mês.'
  },
  {
    icon: <Users className="w-12 h-12 text-pink-500" strokeWidth={2} />,
    title: 'Sincronia de Casal',
    description: 'Divida despesas, acompanhe metas conjuntas e envie comprovantes. Tudo sincronizado em tempo real entre dois celulares.',
    tip: 'Vá em Ajustes > Nuvem para convidar seu parceiro(a).'
  },
  {
    icon: <Trophy className="w-12 h-12 text-yellow-500" strokeWidth={2} />,
    title: 'Motor de Conquistas',
    description: 'Sua disciplina vale ouro. Pague contas em dia, guarde dinheiro e ganhe XP para subir de nível e liberar novos Temas Visuais!',
    tip: 'Quanto maior seu nível, mais estilos premium você desbloqueia.'
  }
];

interface OnboardingProps {
  onComplete: () => void;
}

export function Onboarding({ onComplete }: OnboardingProps) {
  // Controle de Slide e Direção da animação
  const [[page, direction], setPage] = useState([0, 0]);
  const [isVisible, setIsVisible] = useState(true);

  const stepIndex = Math.abs(page % steps.length);
  const step = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;
  const isFirstStep = stepIndex === 0;

  // Variantes de Animação Framer Motion
  const variants = {
    enter: (direction: number) => ({
      x: direction > 0 ? 300 : -300,
      opacity: 0,
      scale: 0.9
    }),
    center: {
      zIndex: 1,
      x: 0,
      opacity: 1,
      scale: 1
    },
    exit: (direction: number) => ({
      zIndex: 0,
      x: direction < 0 ? 300 : -300,
      opacity: 0,
      scale: 0.9
    })
  };

  const handleNext = () => {
    playClick(); // ✅ Feedback Tátil
    if (isLastStep) {
      handleComplete();
    } else {
      setPage([page + 1, 1]);
    }
  };

  const handlePrev = () => {
    playClick(); // ✅ Feedback Tátil
    if (!isFirstStep) {
      setPage([page - 1, -1]);
    }
  };

  const handleSkip = () => {
    playClick();
    handleComplete();
  };

  const handleComplete = () => {
    playSound('levelup' as any); // ✅ Som de triunfo ao entrar no app
    localStorage.setItem(ONBOARDING_KEY, 'true');
    setIsVisible(false);
    setTimeout(onComplete, 400); // Tempo para a animação de saída terminar
  };

  if (!isVisible) return null;

  const progress = ((stepIndex + 1) / steps.length) * 100;

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-background/80 backdrop-blur-xl animate-in fade-in duration-500">
      
      <div className="glass-card max-w-md w-full mx-4 rounded-[40px] border border-white/10 shadow-[0_20px_60px_rgba(0,0,0,0.4)] relative overflow-hidden flex flex-col">
        
        {/* Progress Bar Top */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-zinc-800/50">
          <motion.div 
            className="h-full bg-primary"
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>

        {/* Skip button */}
        <button 
          onClick={handleSkip}
          className="absolute top-5 right-5 p-2 text-zinc-500 hover:text-foreground transition-colors z-20 bg-background/50 rounded-full"
          aria-label="Pular tutorial"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Area de Conteúdo com Animação Deslizante */}
        <div className="relative h-[380px] w-full overflow-hidden flex items-center justify-center mt-4">
          <AnimatePresence initial={false} custom={direction} mode="popLayout">
            <motion.div
              key={page}
              custom={direction}
              variants={variants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{
                x: { type: "spring", stiffness: 300, damping: 30 },
                opacity: { duration: 0.2 }
              }}
              className="absolute w-full px-8 text-center flex flex-col items-center"
            >
              <div className="p-5 bg-background/50 border border-white/5 rounded-full shadow-inner mb-6">
                {step.icon}
              </div>
              
              <h2 className="font-black text-2xl text-foreground uppercase tracking-tighter italic mb-4 leading-tight">
                {step.title}
              </h2>
              
              <p className="text-muted-foreground font-medium leading-relaxed text-sm">
                {step.description}
              </p>

              {step.tip && (
                <div className="mt-6 w-full p-4 bg-primary/5 rounded-2xl border border-primary/20 flex gap-3 text-left">
                  <span className="text-primary shrink-0">💡</span>
                  <p className="text-[11px] text-foreground font-bold tracking-wide uppercase leading-snug">
                    {step.tip}
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Dots de Progresso */}
        <div className="flex justify-center gap-2 pb-6 z-10">
          {steps.map((_, idx) => (
            <div
              key={idx}
              className={cn(
                'h-1.5 rounded-full transition-all duration-300',
                idx === stepIndex ? 'bg-primary w-8' : 'bg-zinc-700 w-2'
              )}
            />
          ))}
        </div>

        {/* Controles de Navegação */}
        <div className="flex items-center justify-between p-6 pt-0 z-10 gap-4">
          <Button
            variant="outline"
            onClick={handlePrev}
            disabled={isFirstStep}
            className={cn(
              "h-14 w-14 rounded-2xl border-white/10 bg-background/50 hover:bg-white/5 transition-all p-0 flex items-center justify-center",
              isFirstStep && 'opacity-0 cursor-default'
            )}
          >
            <ChevronLeft className="w-6 h-6 text-foreground" />
          </Button>

          <Button 
            onClick={handleNext} 
            className="flex-1 h-14 bg-primary hover:bg-primary/90 text-black font-black uppercase text-sm rounded-[20px] shadow-[0_10px_25px_rgba(var(--primary),0.3)] transition-all active:scale-95 tracking-widest"
          >
            {isLastStep ? 'Entrar no App' : 'Próximo Passo'}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// 🛠️ HOOKS E FUNÇÕES DE ESTADO (INTACTOS)
// ============================================================================

// Hook para verificar se deve mostrar onboarding
export function useOnboarding() {
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem(ONBOARDING_KEY);
    if (!completed) {
      setShouldShow(true);
    }
  }, []);

  const resetOnboarding = () => {
    localStorage.removeItem(ONBOARDING_KEY);
    setShouldShow(true);
    window.location.reload();
  };

  const completeOnboarding = () => {
    setShouldShow(false);
  };

  return { shouldShow, resetOnboarding, completeOnboarding };
}

// Export para uso em Settings
export { ONBOARDING_KEY };

// Standalone function to reset onboarding (for use in Settings)
export function resetOnboardingFromSettings() {
  localStorage.removeItem(ONBOARDING_KEY);
  window.location.reload();
}
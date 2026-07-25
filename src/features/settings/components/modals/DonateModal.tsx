import { motion, AnimatePresence } from 'framer-motion';
import { Heart, Copy, Check, X, Coffee, Gem } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';
import { cn } from '@/lib/utils';

interface DonateModalProps {
  isOpen: boolean;
  onClose: () => void;
  pixKey: string;
}

export function DonateModal({ isOpen, onClose, pixKey }: DonateModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    // 1. Copia para a área de transferência
    navigator.clipboard.writeText(pixKey);
    setCopied(true);
    
    // 2. Explosão de Confetes Dourados (Efeito de Elite)
    confetti({
      particleCount: 150,
      spread: 70,
      origin: { y: 0.6 },
      colors: ['#eab308', '#ffffff', '#fbbf24']
    });

    toast.success("Chave Pix Copiada!", {
      description: "Obrigado por fortalecer o projeto! ❤️"
    });

    // Reset do ícone de check após 3 segundos
    setTimeout(() => setCopied(false), 3000);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
          {/* Backdrop com desfoque cinematográfico */}
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-zinc-950/90 backdrop-blur-md"
            onClick={onClose}
          />

          {/* Card do Modal Estilo Glassmorphism */}
          <motion.div
            initial={{ y: 50, opacity: 0, scale: 0.9 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 50, opacity: 0, scale: 0.9 }}
            className="relative w-full max-w-sm bg-zinc-900 border border-yellow-500/30 rounded-[40px] p-8 shadow-2xl overflow-hidden text-center"
          >
            {/* Brilho de fundo decorativo */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-yellow-500/10 blur-[50px] rounded-full opacity-50" />

            <div className="relative z-10 space-y-6">
              {/* Ícone Animado */}
              <div className="flex justify-center">
                <div className="h-20 w-20 bg-yellow-500 rounded-[28px] flex items-center justify-center shadow-2xl shadow-yellow-500/20">
                  <Heart className="text-black fill-black" size={40} />
                </div>
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-black uppercase text-white tracking-tighter italic leading-none">Apoie o Projeto</h2>
                <p className="text-[11px] text-zinc-400 font-bold uppercase leading-relaxed px-2">
                  O FocoFinance é 100% gratuito. Sua doação ajuda a manter os servidores e a evolução do app!
                </p>
              </div>

              {/* Box de Cópia Pix */}
              <div className="bg-black/40 border border-white/5 rounded-3xl p-4 space-y-3">
                <p className="text-[9px] font-black uppercase text-muted-foreground tracking-widest italic leading-none">Toque para copiar a chave Pix</p>
                <Button 
                  onClick={handleCopy}
                  className={cn(
                    "w-full h-14 rounded-2xl transition-all duration-500 font-black uppercase text-xs border-2 shadow-lg",
                    copied 
                      ? "bg-emerald-600 text-white border-emerald-500" 
                      : "bg-white text-black border-transparent hover:bg-zinc-200"
                  )}
                >
                  {copied ? (
                    <><Check className="mr-2" size={18} /> Copiado com Sucesso</>
                  ) : (
                    <><Copy className="mr-2" size={18} /> Copiar Chave Pix</>
                  )}
                </Button>
              </div>

              {/* Badges de agradecimento */}
              <div className="flex items-center justify-center gap-6 py-2">
                <div className="flex flex-col items-center gap-1">
                  <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center border border-white/5">
                    <Coffee size={20} className="text-zinc-600" />
                  </div>
                  <span className="text-[7px] font-black uppercase text-muted-foreground">Café</span>
                </div>
                <div className="flex flex-col items-center gap-1">
                  <div className="h-10 w-10 rounded-xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
                    <Gem size={20} className="text-yellow-500" />
                  </div>
                  <span className="text-[7px] font-black uppercase text-yellow-500">Elite</span>
                </div>
              </div>

              <Button 
                onClick={onClose} 
                variant="ghost" 
                className="w-full text-muted-foreground font-black text-[10px] uppercase hover:text-white transition-colors"
              >
                Voltar aos Ajustes
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
// src/features/couple/components/CoupleSettlementModal.tsx

import { useMemo, useState, useEffect } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { ArrowRight, Wallet, DollarSign, Check } from 'lucide-react';
import { formatCurrency } from '@/core/utils/helpers';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface SettlementProps {
  isOpen: boolean;
  onClose: () => void;

  // Pode vir só avatar/name (mantém compat)
  u1: { name?: string; avatar?: string }; // Eu
  u2: { name?: string; avatar?: string }; // Parceiro

  onConfirm: (amount: number, paidBy: 'user1' | 'user2', note: string) => void;

  // valor sugerido (ex: saldo que falta acertar)
  totalDebt: number;

  settings: any;
}

export function CoupleSettlementModal({
  isOpen,
  onClose,
  u1,
  u2,
  onConfirm,
  totalDebt,
  settings
}: SettlementProps) {
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [payer, setPayer] = useState<'user1' | 'user2'>('user1');

  useEffect(() => {
    if (!isOpen) return;

    setPayer('user1');
    setAmount(totalDebt > 0.01 ? String(Number(totalDebt).toFixed(2)) : '');
    setNote('');
  }, [isOpen, totalDebt]);

  const { from, to } = useMemo(() => {
    if (payer === 'user1') return { from: u1, to: u2 };
    return { from: u2, to: u1 };
  }, [payer, u1, u2]);

  const handleConfirm = () => {
    const val = Number(amount);

    if (!Number.isFinite(val) || val <= 0.01) {
      toast.error('Digite um valor válido');
      return;
    }

    const message = (note || '').trim() || 'Acerto de Contas (Pix)';
    onConfirm(Number(val.toFixed(2)), payer, message);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Acerto de Contas">
      <div className="space-y-6 py-4">
        {/* QUEM ESTÁ PAGANDO */}
        <div className="space-y-2">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-1">
            Quem está pagando?
          </p>

          <div className="grid grid-cols-2 gap-3 px-1">
            <button
              type="button"
              onClick={() => setPayer('user1')}
              className={cn(
                'p-3 rounded-2xl border-2 transition-all flex items-center gap-3 relative bg-zinc-950/30',
                payer === 'user1'
                  ? 'border-primary text-white'
                  : 'border-white/5 text-zinc-400 hover:border-white/10'
              )}
            >
              <Avatar className="w-8 h-8 border border-white/10">
                <AvatarImage src={u1?.avatar || ''} />
                <AvatarFallback className="text-[10px] font-black">EU</AvatarFallback>
              </Avatar>

              <div className="text-left">
                <span className="text-[10px] font-black uppercase block">Você</span>
                <span className="text-[9px] font-bold text-muted-foreground">
                  {u1?.name || 'Carteira 1'}
                </span>
              </div>

              {payer === 'user1' && <Check className="absolute top-2 right-2 w-4 h-4 text-primary" />}
            </button>

            <button
              type="button"
              onClick={() => setPayer('user2')}
              className={cn(
                'p-3 rounded-2xl border-2 transition-all flex items-center gap-3 relative bg-zinc-950/30',
                payer === 'user2'
                  ? 'border-purple-500 text-white'
                  : 'border-white/5 text-zinc-400 hover:border-white/10'
              )}
            >
              <Avatar className="w-8 h-8 border border-white/10">
                <AvatarImage src={u2?.avatar || ''} />
                <AvatarFallback className="text-[10px] font-black">P</AvatarFallback>
              </Avatar>

              <div className="text-left">
                <span className="text-[10px] font-black uppercase block">Parceiro</span>
                <span className="text-[9px] font-bold text-muted-foreground">
                  {u2?.name || 'Carteira 2'}
                </span>
              </div>

              {payer === 'user2' && <Check className="absolute top-2 right-2 w-4 h-4 text-purple-400" />}
            </button>
          </div>
        </div>

        {/* FLUXO VISUAL */}
        <div className="flex items-center justify-between px-4">
          <div className="flex flex-col items-center gap-2">
            <Avatar className="w-14 h-14 border-2 border-primary shadow-[0_0_15px_rgba(34,197,94,0.25)]">
              <AvatarImage src={from?.avatar || ''} />
              <AvatarFallback className="font-black">PAGA</AvatarFallback>
            </Avatar>
            <span className="text-[10px] font-black uppercase text-primary">Paga</span>
          </div>

          <div className="flex flex-col items-center text-muted-foreground">
            <span className="text-[9px] font-bold mb-1 uppercase tracking-widest">Envia PIX</span>
            <div className="w-16 h-[2px] bg-zinc-700 relative">
              <div className="absolute right-0 -top-1.5 text-muted-foreground">
                <ArrowRight size={16} />
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2">
            <Avatar className="w-14 h-14 border-2 border-purple-500 opacity-90">
              <AvatarImage src={to?.avatar || ''} />
              <AvatarFallback className="font-black">REC</AvatarFallback>
            </Avatar>
            <span className="text-[10px] font-black uppercase text-purple-400">Recebe</span>
          </div>
        </div>

        {/* INFO SUGERIDA */}
        {totalDebt > 0.01 && (
          <div className="text-center space-y-1 bg-amber-500/5 p-4 rounded-2xl border border-amber-500/10">
            <p className="text-[10px] text-amber-400 font-bold uppercase tracking-widest">
              Valor sugerido
            </p>
            <p className="text-3xl font-black text-white">
              {formatCurrency(totalDebt, settings?.locale, settings?.currency)}
            </p>
            <p className="text-[9px] text-muted-foreground">
              Para zerar pendências atuais (se quiser).
            </p>
          </div>
        )}

        {/* FORM */}
        <div className="space-y-3">
          <div className="relative">
            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              type="number"
              placeholder="0.00"
              className="pl-9 h-14 text-2xl font-black text-center bg-zinc-950 border-white/10 text-white placeholder:text-zinc-700 focus:border-emerald-500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
              inputMode="decimal"
            />
          </div>

          <Input
            placeholder="Mensagem (Opcional)..."
            className="h-10 text-xs bg-zinc-900/50 border-white/5 text-white"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </div>

        <Button
          onClick={handleConfirm}
          className="w-full h-12 bg-emerald-500 hover:bg-emerald-600 text-black font-black uppercase text-xs tracking-widest rounded-xl shadow-lg transition-transform active:scale-[0.98]"
        >
          <Wallet className="w-4 h-4 mr-2" /> Confirmar Transferência
        </Button>
      </div>
    </Modal>
  );
}

// src/features/couple/components/CouplePaymentActionModal.tsx
// VERSÃO FINAL ELITE — Blindado, Triple-Action e Igualdade de Poder (PONTE DE DADOS INJETADA)

import { useState, useEffect, useMemo } from 'react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { formatCurrency } from '@/core/utils/helpers';
import { 
  RotateCcw, 
  Check, 
  DollarSign, 
  FileText, 
  PieChart, 
  Wallet, 
  AlertTriangle,
  ArrowRightLeft,
  X 
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

type Payer = 'user1' | 'user2';
type PayType = 'quota' | 'total' | 'partial';

interface PaymentActionProps {
  isOpen: boolean;
  onClose: () => void;
  item: any;
  u1: any; // Eu
  u2: any; // Parceiro
  settings: any;
  onConfirmPayment: (amount: number, type: PayType, who: Payer, note?: string) => void;
  onUndo: (paymentId?: string) => void; // Aceita ID para desfazer específico
}

type PaymentsMap = Record<string, number>;

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function getTotalValue(item: any): number {
  return toNum(item?.totalValue ?? item?.amount ?? item?.value ?? item?.total ?? 0);
}

function getPaidTotal(item: any): number {
  const cached = toNum(item?.paidAmount ?? 0);
  if (cached > 0) return cached;
  if (item?.payments && typeof item.payments === 'object' && !Array.isArray(item.payments)) {
    const pm = item.payments as PaymentsMap;
    return Object.values(pm).reduce<number>((acc, v) => acc + toNum(v), 0);
  }
  if (Array.isArray(item?.installments)) {
    return (item.installments as any[]).reduce<number>((acc, inst) => {
      if (typeof inst?.paidAmount === 'number') return acc + inst.paidAmount;
      const pm = (inst?.payments ?? {}) as PaymentsMap;
      return acc + Object.values(pm).reduce<number>((s, v) => s + toNum(v), 0);
    }, 0);
  }
  if (Array.isArray(item?.payments)) {
    return (item.payments as any[]).reduce<number>((acc, p) => acc + toNum(p?.amount), 0);
  }
  return 0;
}

export function CouplePaymentActionModal({
  isOpen, onClose, item, u1, u2, settings, onConfirmPayment, onUndo
}: PaymentActionProps) {
  const [payer, setPayer] = useState<Payer>('user1');
  const [paymentType, setPaymentType] = useState<PayType>('quota');
  const [customAmount, setCustomAmount] = useState('');
  const [note, setNote] = useState('');
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [paymentToUndo, setPaymentToUndo] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (isOpen && item) {
      setCustomAmount('');
      setNote('');
      setPaymentType('quota');
      setPayer('user1');
    }
  }, [isOpen, item]);

  if (!item) return null;

  const totalValue = useMemo(() => getTotalValue(item), [item]);
  const alreadyPaidTotal = useMemo(() => getPaidTotal(item), [item]);
  const remainingTotal = Math.max(0, totalValue - alreadyPaidTotal);

  const shares = item?.shares;
  const u1Share = toNum(shares?.u1Share ?? (totalValue / 2));
  const u2Share = toNum(shares?.u2Share ?? (totalValue / 2));

  // ✅ AQUI ESTÁ A PONTE DE DADOS INJETADA (FIM DO BUG)
  const u1Paid = toNum(item?.paidSummary?.user1 ?? 0);
  const u2Paid = toNum(item?.paidSummary?.user2 ?? 0);

  const currentShareTarget = payer === 'user1' ? u1Share : u2Share;
  const currentPaid = payer === 'user1' ? u1Paid : u2Paid;
  const remainingQuota = Math.max(0, currentShareTarget - currentPaid);

  const potentialCredit = paymentType === 'partial' ? Math.max(0, toNum(customAmount) - remainingTotal) : 0;

  const handleConfirm = () => {
    let finalAmount = 0;
    if (paymentType === 'quota') {
      finalAmount = remainingQuota;
      if (finalAmount <= 0.01) return toast.info('Esta cota já está paga!');
    } else if (paymentType === 'total') {
      finalAmount = remainingTotal;
      if (finalAmount <= 0.01) return toast.info('Nada restante para pagar.');
    } else {
      finalAmount = toNum(customAmount);
      if (finalAmount <= 0) return toast.error('Digite um valor válido');
    }
    onConfirmPayment(finalAmount, paymentType, payer, note);
    onClose();
  };

  const handleUndoTrigger = (pId?: string) => {
    setPaymentToUndo(pId);
    setShowUndoConfirm(true);
  };

  const isPaid = item?.status === 'paid' || item?.phase === 'total_paid' || remainingTotal <= 0.01;

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="Gerenciar Pagamento">
        <div className="space-y-5 py-2">
          
          {/* CABEÇALHO COM IDENTIDADE IGUALITÁRIA */}
          <div className="flex items-center justify-between bg-zinc-900/50 p-4 rounded-2xl border border-white/5">
            <div className={cn("flex flex-col items-center gap-2 flex-1 transition-opacity", payer !== 'user1' && "opacity-40")}>
              <Avatar className="h-10 w-10 border-2 border-primary cursor-pointer" onClick={() => setPayer('user1')}>
                <AvatarImage src={u1?.avatar || u1?.avatarIcon || u1?.photoUrl} />
                <AvatarFallback>EU</AvatarFallback>
              </Avatar>
              <span className="text-[10px] font-black uppercase text-white">Eu</span>
            </div>
            <ArrowRightLeft className="w-4 h-4 text-zinc-600" />
            <div className={cn("flex flex-col items-center gap-2 flex-1 transition-opacity", payer !== 'user2' && "opacity-40")}>
              <Avatar className="h-10 w-10 border-2 border-purple-500 cursor-pointer" onClick={() => setPayer('user2')}>
                <AvatarImage src={u2?.avatar || u2?.avatarIcon || u2?.photoUrl} />
                <AvatarFallback>P</AvatarFallback>
              </Avatar>
              <span className="text-[10px] font-black uppercase text-muted-foreground">Parceiro</span>
            </div>
          </div>

          <div className="text-center">
            <p className="text-[10px] text-muted-foreground uppercase font-black mb-1">{item?.name || 'Conta'}</p>
            <p className="text-3xl font-black text-foreground tracking-tighter">
              {formatCurrency(remainingTotal, settings.locale, settings.currency)}
            </p>
            <p className="text-[9px] font-bold text-muted-foreground uppercase">Restante a Pagar</p>
          </div>

          {isPaid ? (
            <div className="space-y-4">
              <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl flex items-center gap-3 text-emerald-500">
                <Check className="w-5 h-5" />
                <p className="font-black text-xs uppercase">Dívida Quitada!</p>
              </div>
              <Button variant="destructive" className="w-full h-12 rounded-xl uppercase font-black text-xs" onClick={() => handleUndoTrigger()}>
                <RotateCcw className="w-4 h-4 mr-2" /> Desfazer Último
              </Button>
            </div>
          ) : (
            <>
              <Tabs value={paymentType} onValueChange={(v) => setPaymentType(v as PayType)} className="w-full">
                <TabsList className="grid w-full grid-cols-3 h-11 bg-zinc-900 border border-white/5 p-1 rounded-xl">
                  <TabsTrigger value="quota" className="text-[9px] font-black uppercase data-[state=active]:bg-primary data-[state=active]:text-black">
                    Minha Parte
                  </TabsTrigger>
                  <TabsTrigger value="total" className="text-[9px] font-black uppercase data-[state=active]:bg-emerald-500 data-[state=active]:text-black">
                    Total
                  </TabsTrigger>
                  <TabsTrigger value="partial" className="text-[9px] font-black uppercase data-[state=active]:bg-amber-500 data-[state=active]:text-black">
                    Outro
                  </TabsTrigger>
                </TabsList>

                <div className="mt-4 p-4 bg-zinc-900/50 border border-white/5 rounded-xl text-center">
                  <TabsContent value="quota" className="mt-0">
                    <p className="text-lg font-black text-primary">
                      {formatCurrency(remainingQuota, settings.locale, settings.currency)}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase">Restante da sua cota (50%)</p>
                  </TabsContent>
                  <TabsContent value="total" className="mt-0">
                    <p className="text-lg font-black text-emerald-500">
                      {formatCurrency(remainingTotal, settings.locale, settings.currency)}
                    </p>
                    <p className="text-[9px] text-muted-foreground font-bold uppercase">Valor total da dívida</p>
                  </TabsContent>
                  <TabsContent value="partial" className="mt-0 space-y-3">
                    <Input
                      type="number"
                      placeholder="0.00"
                      className="h-12 text-center text-lg font-bold bg-zinc-950 border-white/10"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                    />
                  </TabsContent>
                </div>
              </Tabs>

              <div className="space-y-1">
                <div className="relative">
                  <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Nota (Pix, dinheiro...)"
                    className="pl-9 h-10 text-xs bg-zinc-950 border-white/5"
                  />
                </div>
              </div>

              {/* HISTÓRICO PARA DESFAZER ESPECÍFICO */}
              {Array.isArray(item.payments) && item.payments.length > 0 && (
                <div className="space-y-1 max-h-24 overflow-y-auto custom-scrollbar">
                  {item.payments.map((p: any) => (
                    <div key={p.id} className="flex justify-between items-center p-2 bg-white/5 rounded-lg border border-white/5">
                      <span className="text-[9px] font-bold text-zinc-400">{formatCurrency(p.amount, settings.locale, settings.currency)}</span>
                      <button onClick={() => handleUndoTrigger(p.id)} className="text-red-400 hover:text-red-500">
                        <RotateCcw size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <Button
                onClick={handleConfirm}
                className={cn(
                  "w-full h-12 rounded-xl uppercase font-black text-xs shadow-lg",
                  paymentType === 'total' ? "bg-emerald-500" : paymentType === 'partial' ? "bg-amber-500" : "bg-primary"
                )}
              >
                Confirmar Pagamento
              </Button>
            </>
          )}
        </div>
      </Modal>

      {/* ✅ MODAL DE CONFIRMAÇÃO DE ESTORNO */}
      <Modal isOpen={showUndoConfirm} onClose={() => setShowUndoConfirm(false)} title="DESFAZER?">
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center border border-red-500/20">
            <AlertTriangle className="text-red-500 w-6 h-6" />
          </div>
          <p className="text-sm font-black text-white uppercase">Tem certeza que deseja desfazer?</p>
          <p className="text-[10px] text-muted-foreground px-4">O valor voltará para a dívida e o saldo do casal será recalculado.</p>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="ghost" onClick={() => setShowUndoConfirm(false)}>Não</Button>
            <Button className="bg-red-600 font-black" onClick={() => { onUndo(paymentToUndo); setShowUndoConfirm(false); onClose(); }}>Sim, Desfazer</Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
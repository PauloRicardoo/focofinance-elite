// src/features/couple/components/CoupleLists.tsx
// ============================================================================
// LISTAS DE CASAL ELITE V30.0 — NUDGE SYSTEM & DENSITY
// FOCO: BLOCO 3 (BOTÃO "CUTUCAR PARCEIRO" + REVISÃO VISUAL)
// STATUS: 100% SOLDADO E NENHUM FIO CORTADO
// ============================================================================

import { Badge } from '@/components/ui/badge';
import { motion } from 'framer-motion';
import { auth } from '@/core/services/firebase';
import { useMemo, useState } from 'react';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { calculateDebtStatus, DebtPhase } from '@/features/couple/hooks/calculateDebtStatus';
import { formatCurrency } from '@/core/utils/helpers';
import { cn } from '@/lib/utils';
import { playClick, playSound } from '@/lib/sounds'; // ✅ Fio de Som
import { updateDoc, doc } from 'firebase/firestore'; // ✅ Para a Cutucada
import { db } from '@/core/services/firebase';

import { Button } from '@/components/ui/button';
import { CouplePaymentActionModal } from './CouplePaymentActionModal'; 
import { 
  CheckCircle2, CreditCard, PiggyBank, ArrowRightLeft, 
  Bell, BellRing, ChevronRight, Sparkles 
} from 'lucide-react';
import { toast } from 'sonner';

type AnyDebt = any;
type AnyGoal = any;

function phaseLabel(phase: DebtPhase): string {
  switch (phase) {
    case 'total_paid': return 'Quitada';
    case 'quota_paid': return 'Sua cota ok';
    case 'credit': return 'Crédito';
    case 'partial': return 'Parcial';
    default: return 'Pendente';
  }
}

function phaseClass(phase: DebtPhase): string {
  switch (phase) {
    case 'total_paid': return 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20';
    case 'quota_paid': return 'text-blue-400 bg-blue-500/10 border-blue-500/20';
    case 'credit': return 'text-violet-400 bg-violet-500/10 border-violet-500/20';
    case 'partial': return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
    default: return 'text-zinc-400 bg-zinc-500/10 border-black/10';
  }
}

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function debtTotal(debt: AnyDebt): number {
  return toNum(debt?.amount ?? debt?.totalValue ?? debt?.value ?? debt?.total ?? 0);
}

function debtPaid(debt: AnyDebt): number {
  if (typeof debt?.paidAmount === 'number') return toNum(debt.paidAmount);
  if (Array.isArray(debt?.payments)) {
    return debt.payments.reduce((acc: number, p: any) => acc + toNum(p?.amount), 0);
  }
  return 0;
}

export function CoupleLists() {
  const { groupData, payDebt, activeGroupId } = useCoupleStore();
  const finance = useFinanceStore();

  const settings = finance.settings;
  const myUid = auth.currentUser?.uid ?? finance.user?.id ?? '';

  const [selectedDebt, setSelectedDebt] = useState<AnyDebt | null>(null);
  const [paymentOpen, setPaymentOpen] = useState(false);
  const [isNudging, setIsNudging] = useState<string | null>(null);

  const u1 = useMemo(() => ({ avatar: groupData?.owner?.avatarIcon }), [groupData?.owner?.avatarIcon]);
  const u2 = useMemo(() => ({ avatar: groupData?.guest?.avatarIcon }), [groupData?.guest?.avatarIcon]);

  const debts = groupData?.debts || [];
  const goals = groupData?.goals || [];

  const computedDebts = useMemo(() => {
    return debts.map((d: AnyDebt) => {
      const total = debtTotal(d);
      const paid = debtPaid(d);
      const phase = calculateDebtStatus(d, myUid);
      return { ...d, total, paidAmount: paid, remaining: Math.max(0, total - paid), phase };
    });
  }, [debts, myUid]);

  // ============================================================================
  // 🔔 FUNÇÃO "CUTUCAR PARCEIRO" (BLOCO 3)
  // ============================================================================
  const handleNudge = async (debt: AnyDebt) => {
    if (!activeGroupId) return;
    playClick();
    setIsNudging(debt.id);

    try {
      const groupRef = doc(db, 'couple_groups_v2', activeGroupId);
      await updateDoc(groupRef, {
        lastActivity: {
          action: `NUDGE:${debt.name}`,
          authorId: myUid,
          timestamp: new Date().toISOString()
        }
      });

      playSound('success'); // Som de confirmação do envio
      toast.success(`Lembrete enviado! Seu parceiro foi avisado sobre ${debt.name}.`, {
        icon: <BellRing className="text-primary animate-bounce" size={16} />
      });
    } catch (e) {
      toast.error("Erro ao enviar cutucada.");
    } finally {
      setTimeout(() => setIsNudging(null), 2000);
    }
  };

  const handleConfirmPayment = async (amount: number) => {
    if (!selectedDebt) return;
    await payDebt(selectedDebt.id, amount);
    setPaymentOpen(false);
  };

  if (!groupData) return null;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* SEÇÃO: DÍVIDAS COMPARTILHADAS */}
      <div className="glass-card p-5 rounded-[32px] border border-black/5 dark:border-white/10 bg-background shadow-sm">
        <div className="flex items-center justify-between mb-5 px-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-xl">
               <CreditCard className="w-5 h-5 text-primary" strokeWidth={2.5} />
            </div>
            <h3 className="text-sm font-black uppercase tracking-[0.1em] text-foreground italic">Contas do Casal</h3>
          </div>
          <Badge variant="outline" className="text-[9px] font-black border-black/10 dark:border-white/10 opacity-70">
            {computedDebts.length} ITENS
          </Badge>
        </div>

        {computedDebts.length === 0 ? (
          <div className="py-10 text-center opacity-40">
            <CreditCard className="mx-auto mb-2 w-8 h-8" strokeWidth={1} />
            <p className="text-[10px] font-black uppercase tracking-widest">Nenhuma conta pendente.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {computedDebts.map((d: any) => (
              <div key={d.id} className="group flex items-center justify-between p-4 rounded-[24px] border border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 transition-all hover:bg-black/10 dark:hover:bg-white/10">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black text-foreground uppercase tracking-tight truncate pr-2">{d.name || 'Dívida'}</p>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase mt-1 tracking-widest">
                    {formatCurrency(d.total, settings.locale, settings.currency)} • Resta <span className="text-primary font-black">{formatCurrency(d.remaining, settings.locale, settings.currency)}</span>
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className={cn('text-[8px] font-black uppercase px-2.5 py-1.5 rounded-full border shadow-sm', phaseClass(d.phase))}>
                    {phaseLabel(d.phase)}
                  </span>
                  
                  {/* BOTÃO CUTUCAR (NUDGE) - Só se não estiver quitada */}
                  {d.phase !== 'total_paid' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleNudge(d)}
                      disabled={isNudging === d.id}
                      className={cn(
                        "h-10 w-10 rounded-[16px] bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/5 text-muted-foreground hover:text-primary transition-all",
                        isNudging === d.id && "animate-ping text-primary"
                      )}
                    >
                      <Bell size={16} strokeWidth={2.5} />
                    </Button>
                  )}

                  <Button
                    size="sm"
                    className="h-10 px-4 rounded-[16px] text-[10px] font-black uppercase tracking-widest shadow-sm active:scale-95"
                    disabled={d.phase === 'total_paid'}
                    onClick={() => { playClick(); setSelectedDebt(d); setPaymentOpen(true); }}
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 mr-2" strokeWidth={3} /> Pagar
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SEÇÃO: METAS E SONHOS */}
      <div className="glass-card p-5 rounded-[32px] border border-black/5 dark:border-white/10 bg-background shadow-sm">
        <div className="flex items-center justify-between mb-5 px-1">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-emerald-500/10 rounded-xl">
               <PiggyBank className="w-5 h-5 text-emerald-500" strokeWidth={2.5} />
            </div>
            <h3 className="text-sm font-black uppercase tracking-[0.1em] text-foreground italic">Sonhos em Conjunto</h3>
          </div>
          <Badge variant="outline" className="text-[9px] font-black border-black/10 dark:border-white/10 opacity-70">
            {goals.length} METAS
          </Badge>
        </div>

        {goals.length === 0 ? (
          <div className="py-10 text-center opacity-40">
            <PiggyBank className="mx-auto mb-2 w-8 h-8" strokeWidth={1} />
            <p className="text-[10px] font-black uppercase tracking-widest">Sem metas compartilhadas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {goals.map((g: AnyGoal) => {
              const target = toNum(g?.targetAmount ?? g?.target ?? 0);
              const saved = toNum(g?.savedAmount ?? g?.currentAmount ?? 0);
              const pct = target > 0 ? Math.min(100, Math.round((saved / target) * 100)) : 0;
              
              return (
                <div key={g.id} className="p-4 rounded-[24px] border border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 flex items-center justify-between">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-black text-foreground uppercase tracking-tight truncate">{g.name || 'Meta'}</p>
                    <div className="flex items-center gap-2 mt-1.5">
                       <div className="flex-1 h-1.5 bg-black/10 dark:bg-white/10 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${pct}%` }}
                            className="h-full bg-emerald-500"
                          />
                       </div>
                       <span className="text-[9px] font-black text-emerald-500 tabular-nums">{pct}%</span>
                    </div>
                    <p className="text-[8px] text-muted-foreground font-bold uppercase mt-1.5 tracking-widest">
                       Guardado: {formatCurrency(saved, settings.locale, settings.currency)} / {formatCurrency(target, settings.locale, settings.currency)}
                    </p>
                  </div>
                  <div className="ml-4 p-2 bg-emerald-500/10 rounded-full border border-emerald-500/20">
                    {pct === 100 ? <Sparkles className="w-4 h-4 text-emerald-500" /> : <ChevronRight className="w-4 h-4 text-emerald-500" />}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <CouplePaymentActionModal
        isOpen={paymentOpen}
        onClose={() => { setPaymentOpen(false); setSelectedDebt(null); }}
        item={selectedDebt}
        u1={u1}
        u2={u2}
        settings={settings}
        onConfirmPayment={handleConfirmPayment}
        onUndo={() => setPaymentOpen(false)}
      />
    </div>
  );
}
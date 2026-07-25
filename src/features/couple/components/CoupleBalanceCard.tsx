// src/components/couple/CoupleBalanceCard.tsx
// VERSÃO FINAL V3.2 — Tipos alinhados com CoupleTransaction + progresso correto + sem any

import { useState } from 'react';
import {
  CheckCircle2,
  Zap,
  History,
  ShieldCheck,
  User,
  HandCoins,
  AlertCircle,
  Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { formatCurrency, generateId } from '@/core/utils/helpers';
import { cn } from '@/lib/utils';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { toast } from 'sonner';

type SummaryShape = {
  // Saldos Totais (externo)
  balance: number; // saldo total pendente no grupo (geral)
  myPending: number; // minha parte pendente

  // Saldos internos (acertos)
  settlementBalance?: number; // saldo líquido interno (positivo = a receber, negativo = devo)

  // Progresso
  totalDebt?: number; // valor total original
  paidDebt?: number; // valor já pago

  previousBalance?: number;
  monthBalance?: number;
  [key: string]: unknown;
};

type SettingsShape = {
  locale: string;
  currency: string;
};

interface CoupleBalanceCardProps {
  summary: SummaryShape;
  settings: SettingsShape;
  onOpenSettlement: () => void;
  onSettleAll: () => void;
  onOpenHistory: () => void;
}

export function CoupleBalanceCard({
  summary,
  settings,
  onOpenSettlement,
  onSettleAll,
  onOpenHistory
}: CoupleBalanceCardProps) {
  const { addTransaction } = useCoupleStore();
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // --- 1) DADOS NORMALIZADOS ---
  const settlementTotal = Number(summary?.settlementBalance ?? 0);
  const totalBalance = Number(summary?.balance ?? 0);
  const myPending = Number(summary?.myPending ?? 0);

  const paidAmount = Number(summary?.paidDebt ?? 0);
  const totalDebtOriginal = Number(summary?.totalDebt ?? (myPending + paidAmount));

  const remainingExternal = Math.max(0, totalDebtOriginal - paidAmount);

  const progressPercent =
    totalDebtOriginal > 0
      ? Math.min(100, Math.round((paidAmount / totalDebtOriginal) * 100))
      : 0;

  // --- 2) ESTADOS ---
  const iHaveExternalDebt = myPending > 0.05;
  const hasExternalDebt = totalBalance > 0.05;

  // Só consideramos interno quando não há “externo”
  const hasInternalDebt = !hasExternalDebt && settlementTotal < -0.05;
  const hasInternalCredit = !hasExternalDebt && settlementTotal > 0.05;

  let displayValue = 0;
  let statusText = 'Tudo em dia';
  let statusColor = 'text-zinc-400';
  let bgColor = 'bg-zinc-500/10';
  let progressColor = 'bg-zinc-500';
  let Icon = CheckCircle2;

  if (iHaveExternalDebt) {
    statusText = 'Sua Cota Pendente';
    displayValue = myPending;
    statusColor = 'text-red-500';
    bgColor = 'bg-red-500/10';
    progressColor = 'bg-red-500';
    Icon = ShieldCheck;
  } else if (hasExternalDebt) {
    statusText = 'Aguardando Parceiro';
    displayValue = totalBalance;
    statusColor = 'text-blue-400';
    bgColor = 'bg-blue-500/10';
    progressColor = 'bg-blue-500';
    Icon = User;
  } else if (hasInternalCredit) {
    statusText = 'A Receber';
    displayValue = settlementTotal;
    statusColor = 'text-emerald-400';
    bgColor = 'bg-emerald-500/10';
    progressColor = 'bg-emerald-500';
    Icon = HandCoins;
  } else if (hasInternalDebt) {
    statusText = 'Devo ao Parceiro';
    displayValue = Math.abs(settlementTotal);
    statusColor = 'text-amber-500';
    bgColor = 'bg-amber-500/10';
    progressColor = 'bg-amber-500';
    Icon = AlertCircle;
  }

  // --- 3) AÇÕES ---
  const handleMainAction = () => {
    // Minha pendência ou devo internamente -> confirmar quitação
    if (iHaveExternalDebt || hasInternalDebt) {
      setShowConfirmModal(true);
      return;
    }

    // Tenho crédito interno -> mandar lembrete
    if (hasInternalCredit) {
      void handleRemindPartner();
      return;
    }

    // Se está aguardando parceiro (hasExternalDebt), não faz nada
  };

  const confirmPayment = async () => {
    // ação externa (vem do pai)
    onSettleAll();

    try {
      await addTransaction({
        id: generateId(),
        type: 'settlement',
        description: 'Quitação registrada (via card)',
        amount: Number(displayValue.toFixed(2)),
        beneficiary: 'shared',
        metadata: {
          origin: 'CoupleBalanceCard',
          kind: iHaveExternalDebt ? 'external-settle' : 'internal-settle'
        }
      });

      toast.success('Pagamento confirmado e registrado!');
    } catch (e) {
      console.error(e);
      toast.error('Falha ao registrar a transação');
    } finally {
      setShowConfirmModal(false);
    }
  };

  const handleRemindPartner = async () => {
    try {
      await addTransaction({
        id: generateId(),
        type: 'settlement',
        description: 'Lembrete de acerto enviado',
        amount: 0,
        beneficiary: 'shared',
        metadata: {
          origin: 'CoupleBalanceCard',
          kind: 'reminder'
        }
      });

      toast.success('Lembrete enviado!');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao enviar lembrete');
    }
  };

  const showProgress =
    iHaveExternalDebt && totalDebtOriginal > 0 && (paidAmount > 0 || remainingExternal > 0);

  return (
    <>
      <div
        className={cn(
          'glass-card border relative overflow-hidden flex flex-col transition-all rounded-3xl',
          bgColor.replace('/10', '/5')
        )}
      >
        {/* TOPO */}
        <div className="flex items-center justify-between p-5 pb-2">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                'p-3 rounded-2xl flex items-center justify-center transition-colors shadow-lg shadow-black/5',
                bgColor
              )}
            >
              <Icon className={cn('w-6 h-6', statusColor)} />
            </div>

            <div>
              <p className="text-[10px] font-black uppercase text-muted-foreground tracking-wider mb-0.5">
                {statusText}
              </p>

              <p className={cn('font-display font-black text-3xl tracking-tighter leading-none', statusColor)}>
                {Math.abs(displayValue) > 0.05
                  ? formatCurrency(Math.abs(displayValue), settings.locale, settings.currency)
                  : 'Zerado'}
              </p>
            </div>
          </div>

          <Button
            size="icon"
            variant="ghost"
            onClick={onOpenHistory}
            className="h-10 w-10 text-muted-foreground hover:text-white hover:bg-white/10 rounded-full transition-colors"
          >
            <History className="w-5 h-5" />
          </Button>
        </div>

        {/* BARRA DE PROGRESSO (somente para pendência externa minha) */}
        {showProgress && (
          <div className="px-5 pb-4">
            <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground mb-1.5">
              <span>Pago: {progressPercent}%</span>
              <span>Restante: {formatCurrency(remainingExternal, settings.locale, settings.currency)}</span>
            </div>
            <div className="h-2 w-full bg-black/20 rounded-full overflow-hidden">
              <div
                className={cn('h-full transition-all duration-1000', progressColor)}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        )}

        {/* RODAPÉ */}
        {(hasExternalDebt || hasInternalDebt || hasInternalCredit || iHaveExternalDebt) && (
          <div className="grid grid-cols-2 gap-px bg-white/5 border-t border-white/5 mt-auto">
            <button
              onClick={handleMainAction}
              className="h-12 flex items-center justify-center gap-2 text-[10px] font-black uppercase text-white hover:bg-white/5 transition-colors active:scale-[0.98]"
            >
              {(iHaveExternalDebt || hasInternalDebt) ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" /> Quitar Tudo
                </>
              ) : hasInternalCredit ? (
                <>
                  <Send className="w-4 h-4 text-blue-400" /> Enviar Lembrete
                </>
              ) : (
                <span className="text-muted-foreground">Aguardando</span>
              )}
            </button>

            <button
              onClick={onOpenSettlement}
              className="h-12 flex items-center justify-center gap-2 text-[10px] font-black uppercase text-white hover:bg-white/5 transition-colors active:scale-[0.98] border-l border-white/5"
            >
              <Zap className="w-4 h-4 text-yellow-500" />
              {hasInternalCredit || hasInternalDebt ? 'Registrar PIX' : 'Pagar Parcial'}
            </button>
          </div>
        )}
      </div>

      {/* MODAL */}
      <Modal isOpen={showConfirmModal} onClose={() => setShowConfirmModal(false)} title="CONFIRMAR PAGAMENTO">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-emerald-500 bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/20">
            <ShieldCheck className="w-8 h-8 shrink-0" />
            <div>
              <p className="text-sm font-bold uppercase">Quitação</p>
              <p className="text-[10px] opacity-80">Isso vai zerar sua pendência atual.</p>
            </div>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium text-center px-4">
            Confirmar pagamento de{' '}
            <span className="text-white font-black text-lg block mt-1">
              {formatCurrency(Math.abs(displayValue), settings.locale, settings.currency)}
            </span>
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button
              variant="ghost"
              className="h-12 bg-zinc-800 text-white hover:bg-zinc-700 rounded-xl font-bold"
              onClick={() => setShowConfirmModal(false)}
            >
              Cancelar
            </Button>
            <Button
              className="h-12 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-900/20"
              onClick={confirmPayment}
            >
              Confirmar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

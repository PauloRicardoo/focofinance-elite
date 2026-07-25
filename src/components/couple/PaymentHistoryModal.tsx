import { useMemo } from 'react';
import { Modal } from '@/components/ui/modal';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { formatCurrency, formatDateShort } from '@/core/utils/helpers';
import {
  ArrowLeftRight,
  ShieldCheck,
  Receipt,
  CalendarClock,
  Target,
} from 'lucide-react';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { cn } from '@/lib/utils';

interface HistoryProps {
  isOpen: boolean;
  onClose: () => void;
  selectedMonth: string;
}

export function PaymentHistoryModal({
  isOpen,
  onClose,
  selectedMonth,
}: HistoryProps) {
  const { coupleMode, debts, settings } = useFinanceStore() as any;

  const u1Avatar = coupleMode.user1Avatar || '/favicon.ico';
  const u2Avatar = coupleMode.user2Avatar;

  const historyItems = useMemo(() => {
    const items: any[] = [];
    const now = new Date();
    const limitDate = new Date();
    limitDate.setDate(now.getDate() - 60);

    /* ==========================================
       1. ACERTOS / LIQUIDAÇÕES
    ========================================== */
    (coupleMode?.settlements || []).forEach((s: any) => {
      if (!s.date) return;

      const sDate = new Date(s.date);
      if (sDate < limitDate) return;

      const isFullSettle =
        s.note?.includes('Liquidação') || s.note?.includes('Zerar');

      items.push({
        id: s.id,
        date: s.date,
        fullDate: sDate,
        type: isFullSettle ? 'settle_all' : 'settlement',
        title: isFullSettle
          ? 'Dívida Zerada'
          : s.note || 'Transferência PIX',
        amount: Number(s.amount),
        who: s.paidBy,
        icon: isFullSettle ? ShieldCheck : ArrowLeftRight,
        color: isFullSettle ? 'text-green-600' : 'text-blue-500',
        bg: isFullSettle ? 'bg-green-500/10' : 'bg-blue-500/10',
      });
    });

    /* ==========================================
       2. PAGAMENTOS DE DÍVIDAS (CORRIGIDO)
       - paid → total
       - partial / both → parcial
       - pending → IGNORA
    ========================================== */
    (debts || [])
      .filter((d: any) => d.isShared)
      .forEach((d: any) => {
        (d.installments || []).forEach((i: any) => {
          const isPaid = i.status === 'paid';
          const isPartial = i.status === 'partial' || i.status === 'both';

          // 🔥 REGRA CORRETA
          if ((isPaid || isPartial) && i.paidAt) {
            const pDate = new Date(i.paidAt);
            if (pDate < limitDate) return;

            items.push({
              id: i.id,
              date: i.paidAt.split('T')[0],
              fullDate: pDate,
              type: isPaid ? 'debt_paid' : 'debt_partial',
              title: isPaid
                ? `Pagou: ${d.name}`
                : `Pagamento parcial: ${d.name}`,
              amount: Number(i.value),
              who: i.paidBy,
              icon: Receipt,
              color: isPaid ? 'text-muted-foreground' : 'text-amber-500',
              bg: isPaid ? 'bg-muted' : 'bg-amber-500/10',
            });
          }
        });
      });

    /* ==========================================
       3. DEPÓSITOS EM METAS
    ========================================== */
    (coupleMode?.goals || []).forEach((g: any) => {
      (g.history || []).forEach((h: any) => {
        const hDate = new Date(h.date);
        if (hDate < limitDate) return;

        items.push({
          id: h.id,
          date: h.date.split('T')[0],
          fullDate: hDate,
          type: 'goal_deposit',
          title: `Depósito: ${g.title}`,
          amount: Number(h.amount),
          who: h.who,
          icon: Target,
          color: 'text-amber-500',
          bg: 'bg-amber-500/10',
        });
      });
    });

    return items.sort(
      (a, b) => b.fullDate.getTime() - a.fullDate.getTime()
    );
  }, [coupleMode.settlements, debts, coupleMode.goals]);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="ÚLTIMOS 60 DIAS">
      <div className="space-y-4 py-2 custom-scrollbar max-h-[70vh] overflow-y-auto pr-2">
        {historyItems.length === 0 ? (
          <div className="py-12 text-center opacity-50 flex flex-col items-center">
            <CalendarClock className="w-12 h-12 text-muted-foreground mb-2" />
            <p className="text-[10px] font-black uppercase text-muted-foreground">
              Nenhuma movimentação recente
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {historyItems.map((item) => {
              const isUser1 = item.who === 'user1';
              const avatarUrl = isUser1 ? u1Avatar : u2Avatar;
              const userName = isUser1
                ? coupleMode.user1Name || 'Eu'
                : coupleMode.user2Name || 'Parceiro';

              const Icon = item.icon;

              return (
                <div
                  key={item.id}
                  className="glass-card p-3 flex items-center gap-3 border border-border animate-in slide-in-from-bottom-2 bg-card/50"
                >
                  <div
                    className={cn(
                      'h-10 w-10 rounded-xl flex items-center justify-center shrink-0',
                      item.bg,
                      item.color
                    )}
                  >
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start">
                      <p className="text-xs font-black uppercase text-foreground truncate pr-2">
                        {item.title}
                      </p>
                      <span className="text-[9px] font-bold text-muted-foreground shrink-0">
                        {formatDateShort(item.date)}
                      </span>
                    </div>

                    <div className="flex justify-between items-end mt-1">
                      <div className="flex items-center gap-1.5">
                        <Avatar className="w-4 h-4 border border-border">
                          <AvatarImage src={avatarUrl} />
                          <AvatarFallback className="text-[6px]">
                            {isUser1 ? 'EU' : 'P'}
                          </AvatarFallback>
                        </Avatar>
                        <span className="text-[9px] font-bold text-muted-foreground uppercase truncate max-w-[80px]">
                          {userName.split(' ')[0]}
                        </span>
                      </div>

                      <p
                        className={cn(
                          'text-sm font-black tracking-tight',
                          item.color
                        )}
                      >
                        {formatCurrency(
                          item.amount,
                          settings.locale,
                          settings.currency
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </Modal>
  );
}

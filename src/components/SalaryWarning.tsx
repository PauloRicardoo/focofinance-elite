// FocoFinance - Salary Warning (Versão Elite V5.5 - Fix Types)
// Lógica de Fluxo de Caixa (Inteligente) + UI com 3 Botões + Dismiss 24h

import { useFinanceStore } from '@/core/store/useFinanceStore';
import { formatCurrency, isValidDate } from '@/core/utils/helpers';
import { AlertTriangle, CalendarClock, TrendingDown, PlusCircle, CheckCircle2, ListTodo, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export function SalaryWarning() {
  const navigate = useNavigate();
  const { user, debts, expenses, fixedExpenses, incomes, settings, updateSettings } = useFinanceStore();
  
  const salaryDay = user?.salaryDay || 5;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  // --- 1. CÁLCULOS FINANCEIROS (FLUXO DE CAIXA) ---
  const financialState = useMemo(() => {
    // A. Total de Entradas (Salário Base + Rendas Extras do Mês)
    const baseSalary = user?.salary || 0;
    
    const extraIncome = (incomes || []).reduce((acc, inc) => {
        // 🔥 CORREÇÃO: Usando apenas .date (padrão novo)
        const dateStr = inc.date;
        
        if (!isValidDate(dateStr)) return acc;
        const d = new Date(dateStr!);
        if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
            return acc + (inc.amount || 0);
        }
        return acc;
    }, 0);

    const totalIncome = baseSalary + extraIncome;

    // B. Gastos JÁ Realizados (Despesas + Parcelas Pagas + Fixas Pagas)
    const variableSpent = (expenses || []).reduce((acc, item) => {
      if (!item.date) return acc;
      const d = new Date(item.date);
      if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
        return acc + (item.amount || 0);
      }
      return acc;
    }, 0);

    const paidDebts = (debts || []).reduce((acc, debt) => {
      return acc + (debt.installments || [])
        .filter(i => {
            if (i.status !== 'paid' || !i.paidAt) return false;
            const d = new Date(i.paidAt);
            return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
        })
        .reduce((sum, i) => sum + i.value, 0);
    }, 0);

    // Assume fixas pagas se o dia de vencimento já passou
    const paidFixed = (fixedExpenses || []).reduce((acc, item) => {
        if (!item.isActive) return acc;
        if (item.dueDay < currentDay) return acc + item.amount;
        return acc;
    }, 0);

    const totalSpent = variableSpent + paidDebts + paidFixed;
    
    // CAIXA ATUAL ESTIMADO (Dinheiro na mão hoje)
    const currentBalance = totalIncome - totalSpent;

    return { currentBalance };
  }, [user, expenses, fixedExpenses, debts, incomes, currentMonth, currentYear]);


  // --- 2. PREVISÃO FUTURA (ATÉ O SALÁRIO) ---
  
  // Data do próximo salário
  let nextSalaryDate: Date;
  if (currentDay >= salaryDay) {
    nextSalaryDate = new Date(currentYear, currentMonth + 1, salaryDay);
  } else {
    nextSalaryDate = new Date(currentYear, currentMonth, salaryDay);
  }
  
  // Contas que vencem HOJE ou ANTES do salário
  const pendingBeforeSalary = (debts || []).flatMap(debt => {
    return (debt.installments || []).filter(inst => {
      if (inst.status === 'paid') return false;
      if (!inst.dueDate || !isValidDate(inst.dueDate)) return false;
      
      const dueDate = new Date(inst.dueDate);
      const adjustedDue = new Date(dueDate.valueOf() + dueDate.getTimezoneOffset() * 60000);
      adjustedDue.setHours(0,0,0,0);
      
      return adjustedDue >= today && adjustedDue < nextSalaryDate;
    });
  });

  const totalPendingAmount = pendingBeforeSalary.reduce((sum, inst) => sum + (inst.value || 0), 0);

  // --- 3. ANÁLISE DE RISCO ---
  // Se (Dinheiro na Mão) - (Contas Iminentes) < 0, então FERROU.
  const projectedBalance = financialState.currentBalance - totalPendingAmount;
  const isNegativeProjection = projectedBalance < 0;
  const daysUntilSalary = Math.ceil((nextSalaryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  // --- 4. LÓGICA DE DISMISS (24 HORAS) ---
  const dismissKey = `salary-warning-dismissed-${today.toISOString().split('T')[0]}`;
  const isDismissed = settings.dismissedAlerts?.includes(dismissKey);

  // Se não houver risco ou já foi dispensado hoje, não exibe
  if (!isNegativeProjection || daysUntilSalary <= 0 || isDismissed) return null;

  const handleDismiss = () => {
    updateSettings({
      dismissedAlerts: [...(settings.dismissedAlerts || []), dismissKey]
    });
    toast.info("Aviso ocultado por 24 horas.", {
        description: "Se o saldo continuar negativo amanhã, eu te aviso novamente."
    });
  };

  return (
    <div className={cn(
      "glass-card p-4 border-l-4 animate-in slide-in-from-right-2 duration-700 bg-destructive/5 border-destructive relative group"
    )}>
      {/* Botão X para fechar rápido */}
      <button 
        onClick={handleDismiss}
        className="absolute top-2 right-2 p-1 text-muted-foreground hover:text-foreground opacity-50 hover:opacity-100 transition-opacity"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="flex items-start gap-3">
        <div className="p-2 bg-destructive/10 rounded-full shrink-0 mt-0.5">
            <TrendingDown className="w-5 h-5 text-destructive animate-pulse" />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-black text-sm text-foreground flex items-center gap-2 uppercase tracking-tight">
            🚨 Saldo Insuficiente Previsto!
          </h3>
          
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed pr-2">
            Seu saldo atual não cobre os <span className="font-black text-destructive">{formatCurrency(totalPendingAmount, settings.locale, settings.currency)}</span> que vencem nos próximos {daysUntilSalary} dias.
          </p>
          
          {/* Status Bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-3 mb-3 text-[10px] font-bold uppercase text-muted-foreground bg-black/20 p-2 rounded-lg">
            <div className="flex items-center gap-1">
              <CalendarClock className="w-3 h-3" />
              <span>{daysUntilSalary} dias p/ receber</span>
            </div>
            <div className="flex items-center gap-1 text-destructive">
              <AlertTriangle className="w-3 h-3" />
              <span>Faltam: {formatCurrency(Math.abs(projectedBalance), settings.locale, settings.currency)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-3">
             {/* BOTÃO 1: RENDA EXTRA */}
             <Button 
               size="sm" 
               className="h-8 text-[9px] font-black uppercase bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg flex items-center gap-2"
               onClick={() => navigate('/income')}
             >
               <PlusCircle className="w-3 h-3" /> Renda Extra
             </Button>
             
             {/* BOTÃO 2: VER CONTAS (Com contador) */}
             <Button 
               size="sm" 
               variant="secondary"
               className="h-8 text-[9px] font-black uppercase bg-white/10 hover:bg-white/20 text-foreground flex items-center gap-2"
               onClick={() => navigate('/debts')}
             >
               <ListTodo className="w-3 h-3" /> Ver {pendingBeforeSalary.length} Contas
             </Button>
          </div>

          {/* BOTÃO 3: ESTOU CIENTE (Rodapé) */}
          <button 
            onClick={handleDismiss}
            className="w-full mt-3 py-1 text-[9px] font-bold text-muted-foreground uppercase hover:text-foreground hover:underline transition-colors flex items-center justify-center gap-1"
          >
            <CheckCircle2 className="w-3 h-3" /> Estou ciente
          </button>
        </div>
      </div>
    </div>
  );
}
// FocoFinance - Yearly Overview Page (Versão Elite - Final Fix)
// Linha do Tempo Financeira com Alerta de Comprometimento

import { useMemo } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { formatCurrency } from '@/core/utils/helpers';
import { 
  CalendarRange, 
  TrendingUp, 
  TrendingDown, 
  ArrowLeft, 
  AlertCircle, 
  CheckCircle2,
  Wallet
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function YearlyOverviewPage() {
  const { debts, incomes, fixedExpenses, settings } = useFinanceStore();

  const monthlyProjections = useMemo(() => {
    const projections = [];
    const today = new Date();
    
    // Gera projeção para os próximos 12 meses
    for (let i = 0; i < 12; i++) {
      const targetDate = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const year = targetDate.getFullYear();
      const month = targetDate.getMonth();
      
      // 1. Calcular Renda Total (Baseado na data de recebimento)
      let monthlyTotalIncome = 0;
      incomes.forEach((income) => {
        // 🔥 CORREÇÃO: Usando apenas .date
        const incomeDate = new Date(income.date);
        if (incomeDate.getFullYear() === year && incomeDate.getMonth() === month) {
           monthlyTotalIncome += income.amount;
        }
      });

      // 2. Calcular Gastos Fixos (Estimativa: repete todo mês se ativo)
      const monthlyFixedOut = fixedExpenses
        .filter(f => f.isActive)
        .reduce((acc, f) => acc + f.amount, 0);

      // 3. Calcular Parcelas de Dívidas (Baseado no vencimento real)
      let monthlyDebtPayments = 0;
      debts.forEach((debt) => {
        debt.installments.forEach((installment) => {
          if (installment.status !== 'paid') {
            const dueDate = new Date(installment.dueDate);
            if (dueDate.getFullYear() === year && dueDate.getMonth() === month) {
              monthlyDebtPayments += installment.value;
            }
          }
        });
      });

      const totalExpenses = monthlyFixedOut + monthlyDebtPayments;
      const balance = monthlyTotalIncome - totalExpenses;
      
      projections.push({
        monthName: targetDate.toLocaleDateString('pt-BR', { month: 'long' }),
        year: targetDate.getFullYear(),
        income: monthlyTotalIncome,
        expenses: totalExpenses,
        balance,
        isPositive: balance >= 0,
        commitmentPercent: monthlyTotalIncome > 0 ? (totalExpenses / monthlyTotalIncome) * 100 : 0
      });
    }

    return projections;
  }, [debts, incomes, fixedExpenses]);

  const totalYearlyIncome = monthlyProjections.reduce((acc, p) => acc + p.income, 0);
  const totalYearlyExpenses = monthlyProjections.reduce((acc, p) => acc + p.expenses, 0);

  return (
    <div className="space-y-6 animate-fade-in pb-24 px-4 pt-4">
      {/* Header Premium */}
      <div className="flex items-center gap-3">
        <Link to="/">
          <Button variant="ghost" size="icon" className="rounded-full bg-secondary/20 hover:bg-secondary/40">
            <ArrowLeft className="w-5 h-5" />
          </Button>
        </Link>
        <div>
          <h1 className="font-display text-2xl font-black flex items-center gap-2 uppercase tracking-tighter text-foreground">
            <CalendarRange className="w-6 h-6 text-primary" />
            Visão Anual
          </h1>
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest">Projeção Financeira</p>
        </div>
      </div>

      {/* Cards de Resumo Anual */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4 border-b-2 border-success/30 bg-success/5">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4 text-success" />
            <span className="text-[9px] font-black text-muted-foreground uppercase">Receita (12m)</span>
          </div>
          <p className="font-display font-black text-lg text-success tracking-tighter">
            {formatCurrency(totalYearlyIncome, settings.locale, settings.currency)}
          </p>
        </div>
        <div className="glass-card p-4 border-b-2 border-destructive/30 bg-destructive/5">
          <div className="flex items-center gap-2 mb-1">
            <TrendingDown className="w-4 h-4 text-destructive" />
            <span className="text-[9px] font-black text-muted-foreground uppercase">Gastos (12m)</span>
          </div>
          <p className="font-display font-black text-lg text-destructive tracking-tighter">
            {formatCurrency(totalYearlyExpenses, settings.locale, settings.currency)}
          </p>
        </div>
      </div>

      {/* Listagem de Projeção Mensal */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 px-1">
          <Wallet className="w-4 h-4 text-primary" />
          <h2 className="text-xs font-black uppercase text-muted-foreground tracking-widest">Saúde Mensal Estimada</h2>
        </div>
        
        <div className="grid gap-3">
          {monthlyProjections.map((item, index) => (
            <div 
              key={index} 
              className={cn(
                "glass-card p-4 relative overflow-hidden border-l-4 transition-all hover:scale-[1.01]",
                item.isPositive ? "border-success/50" : "border-destructive/50 bg-destructive/5"
              )}
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="font-black text-base uppercase text-foreground leading-none">
                    {item.monthName}
                  </h3>
                  <p className="text-[10px] text-muted-foreground font-bold mt-1">{item.year}</p>
                </div>
                {item.isPositive ? (
                  <CheckCircle2 className="w-5 h-5 text-success/70" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-destructive animate-pulse" />
                )}
              </div>

              {/* Grid de Valores */}
              <div className="grid grid-cols-3 gap-2 border-y border-white/5 py-3">
                <div className="text-center">
                  <p className="text-[8px] font-black text-muted-foreground uppercase">Entradas</p>
                  <p className="text-[11px] font-bold text-success">
                    {formatCurrency(item.income, settings.locale, settings.currency)}
                  </p>
                </div>
                <div className="text-center border-x border-white/5">
                  <p className="text-[8px] font-black text-muted-foreground uppercase">Saídas</p>
                  <p className="text-[11px] font-bold text-destructive">
                    {formatCurrency(item.expenses, settings.locale, settings.currency)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-[8px] font-black text-muted-foreground uppercase">Saldo Livre</p>
                  <p className={cn("text-[11px] font-black", item.isPositive ? "text-success" : "text-destructive")}>
                    {formatCurrency(item.balance, settings.locale, settings.currency)}
                  </p>
                </div>
              </div>

              {/* Barra de Comprometimento */}
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-[8px] font-black uppercase text-muted-foreground">
                  <span>Comprometimento da Renda</span>
                  <span className={item.commitmentPercent > 90 ? "text-destructive" : "text-primary"}>
                    {item.commitmentPercent.toFixed(0)}%
                  </span>
                </div>
                <div className="w-full h-1.5 bg-secondary/30 rounded-full overflow-hidden">
                  <div 
                    className={cn(
                      "h-full transition-all duration-1000 ease-out",
                      item.commitmentPercent > 90 ? "bg-destructive" : "bg-primary"
                    )}
                    style={{ width: `${Math.min(item.commitmentPercent, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
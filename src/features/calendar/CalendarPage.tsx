// src/features/calendar/CalendarPage.tsx
// ============================================================================
// AGENDA 360º ELITE V32.0 — CROSS-PLATFORM EDITION (WEB & MOBILE)
// FOCO: LAYOUT DUPLO (DASHBOARD NO PC) E TIMELINE PREMIUM
// ============================================================================

import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useTaskStore } from '@/features/tasks/store/useTaskStore';
import { formatCurrency, formatDateShort, getDaysUntil, isValidDate } from '@/core/utils/helpers';
import { playClick } from '@/lib/sounds'; 
import { 
  Calendar as CalendarIcon, 
  Clock, 
  AlertCircle,
  CalendarCheck,
  CreditCard,
  TrendingUp,
  Home,
  RefreshCw, 
  Check,
  ChevronRight,
  Activity,
  ArrowRightLeft
} from 'lucide-react';
import { cn } from '@/lib/utils';

export default function CalendarPage() {
  const navigate = useNavigate();
  
  const { debts, incomes, fixedExpenses, settings } = useFinanceStore();
  const { tasks } = useTaskStore();

  const [selectedFilter, setSelectedFilter] = useState<'all' | '7' | '30'>('30');

  // ============================================================================
  // 🧠 MOTOR DE UNIFICAÇÃO 360º (FINANÇAS + MISSÕES)
  // ============================================================================
  const allEvents = useMemo(() => {
    const events: any[] = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (debts && debts.length > 0) {
      debts.forEach(debt => {
        if (debt.installments) {
          debt.installments.forEach(inst => {
            if (inst.status !== 'paid' && isValidDate(inst.dueDate)) {
              events.push({
                id: inst.id, parentId: debt.id, type: 'debt',
                title: debt.name, subtitle: `Parcela ${inst.number} de ${debt.installmentsCount || '?'}`,
                value: Number(inst.value || 0), date: inst.dueDate, icon: CreditCard, color: 'text-foreground'
              });
            }
          });
        }
      });
    }

    if (incomes && incomes.length > 0) {
      incomes.forEach(income => {
        if (!isValidDate(income.date)) return;
        const baseDate = new Date(income.date);

        if (income.isRecurring) {
          const currentMonthDate = new Date(today.getFullYear(), today.getMonth(), baseDate.getDate());
          events.push({
            id: `${income.id}-current`, parentId: income.id, type: 'income',
            title: income.name, subtitle: 'Recebimento Recorrente',
            value: Number(income.amount || 0), date: currentMonthDate.toISOString(),
            icon: TrendingUp, isRecurring: true, color: 'text-emerald-500'
          });

          const nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, baseDate.getDate());
          events.push({
            id: `${income.id}-next`, parentId: income.id, type: 'income',
            title: income.name, subtitle: 'Projeção Próximo Mês',
            value: Number(income.amount || 0), date: nextMonthDate.toISOString(),
            icon: TrendingUp, isRecurring: true, color: 'text-emerald-500'
          });
        } else {
          events.push({
            id: income.id, parentId: income.id, type: 'income',
            title: income.name, subtitle: 'Renda Pontual',
            value: Number(income.amount || 0), date: income.date,
            icon: TrendingUp, isRecurring: false, color: 'text-emerald-500'
          });
        }
      });
    }

    if (fixedExpenses && fixedExpenses.length > 0) {
      fixedExpenses.forEach(expense => {
        if (expense.isActive) {
          const currentMonthKey = `${today.getFullYear()}-${today.getMonth()}`;
          const isPaid = expense.paymentHistory?.some(h => h.month === currentMonthKey);

          if (!isPaid) {
            let dueDate = new Date(today.getFullYear(), today.getMonth(), expense.dueDay);
            if (dueDate < today) {
              dueDate.setMonth(dueDate.getMonth() + 1);
            }
            events.push({
              id: expense.id, parentId: expense.id, type: 'fixed',
              title: expense.name, subtitle: 'Compromisso Fixo',
              value: Number(expense.amount || 0), date: dueDate.toISOString(),
              icon: Home, color: 'text-primary'
            });
          }
        }
      });
    }

    if (tasks && tasks.length > 0) {
      tasks.forEach(task => {
        if (!task.completed && task.date && isValidDate(task.date)) {
          events.push({
            id: task.id, parentId: task.id, type: 'task',
            title: task.title, subtitle: `Missão: ${task.category.toUpperCase()}`,
            value: 0, date: task.date, icon: Check, color: 'text-blue-500'
          });
        }
      });
    }

    return events.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [debts, incomes, fixedExpenses, tasks]);

  const filteredEvents = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selectedFilter === 'all') return allEvents;

    const daysLimit = parseInt(selectedFilter);
    const horizonDate = new Date(today);
    horizonDate.setDate(horizonDate.getDate() + daysLimit);

    return allEvents.filter(ev => {
      const evDate = new Date(ev.date);
      return evDate <= horizonDate;
    });
  }, [allEvents, selectedFilter]);

  const groupedByDate = useMemo(() => {
    const groups: Record<string, typeof filteredEvents> = {};
    filteredEvents.forEach(ev => {
      const dateKey = ev.date.split('T')[0];
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(ev);
    });
    return Object.keys(groups).sort().reduce((obj, key) => {
      obj[key] = groups[key];
      return obj;
    }, {} as typeof groups);
  }, [filteredEvents]);

  // Cálculos Avançados para o Painel PC
  const periodBalance = useMemo(() => {
    return filteredEvents.reduce((acc, ev) => {
      if (ev.type === 'income') return acc + ev.value;
      if (ev.type === 'task') return acc;
      return acc - ev.value;
    }, 0);
  }, [filteredEvents]);

  const stats = useMemo(() => {
    return filteredEvents.reduce((acc, ev) => {
      if (ev.type === 'income') acc.income += ev.value;
      if (ev.type === 'debt' || ev.type === 'fixed') acc.expense += ev.value;
      if (ev.type === 'task') acc.tasks += 1;
      return acc;
    }, { income: 0, expense: 0, tasks: 0 });
  }, [filteredEvents]);

  const handleEventClick = (event: any) => {
    playClick(); 
    switch (event.type) {
      case 'debt': navigate(`/debts?highlight=${event.parentId}`); break;
      case 'income': navigate('/income'); break;
      case 'fixed': navigate('/fixed-expenses'); break;
      case 'task': navigate('/tasks'); break;
    }
  };

  const handleFilterClick = (filter: 'all' | '7' | '30') => {
    playClick(); 
    setSelectedFilter(filter);
  };

  const formatDisplayValue = (val: number) => {
    if (settings.privacyMode) return 'R$ ••••';
    return formatCurrency(Math.abs(val), settings.locale, settings.currency);
  };

  return (
    // 🔥 MUDANÇA 1: Destravei a tela (lg:max-w-6xl) e montei o Flex Container para o PC
    <div className="min-h-screen bg-background pb-32 animate-in fade-in duration-500 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER ELITE */}
        <header className="pt-8 lg:pt-0 space-y-1">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-primary/10 rounded-[20px] shadow-inner">
              <CalendarIcon className="w-6 h-6 text-primary" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-black text-foreground uppercase tracking-tighter leading-none italic">
                Agenda 360º
              </h1>
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-[0.2em] mt-1">
                Visão Geral de Compromissos
              </p>
            </div>
          </div>
        </header>

        {/* BARRA DE FILTROS */}
        <div>
          <div className="flex p-1.5 glass-card rounded-[24px] border border-white/5 dark:border-white/10 shadow-sm">
            {[
              { id: '7', label: '7 Dias' },
              { id: '30', label: '30 Dias' },
              { id: 'all', label: 'Todos' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => handleFilterClick(f.id as any)}
                className={cn(
                  "flex-1 py-3 lg:py-4 rounded-[20px] text-[10px] lg:text-xs font-black uppercase tracking-widest transition-all duration-300",
                  selectedFilter === f.id 
                    ? "bg-primary text-black shadow-[0_8px_20px_rgba(var(--primary),0.3)] scale-[1.02]" 
                    : "text-muted-foreground hover:text-foreground hover:bg-black/5 dark:hover:bg-white/5"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* RESUMO FINANCEIRO DO PERÍODO (Escondido no PC, pois vai para a Lateral) */}
        <div className="block lg:hidden">
          <div className={cn(
            "glass-card p-6 rounded-[28px] border-l-4 relative overflow-hidden transition-all shadow-md",
            periodBalance >= 0 ? "border-emerald-500 bg-emerald-500/5" : "border-red-500 bg-red-500/5"
          )}>
            <div className="relative z-10 flex justify-between items-end">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <Clock className={cn("w-4 h-4", periodBalance >= 0 ? "text-emerald-500" : "text-red-500")} />
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                    Resultado Estimado
                  </span>
                </div>
                <p className={cn(
                  "text-4xl font-black tracking-tighter leading-none",
                  periodBalance >= 0 ? "text-emerald-500" : "text-red-500"
                )}>
                  {periodBalance >= 0 ? '+' : '-'}{formatDisplayValue(periodBalance)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[8px] font-black text-muted-foreground uppercase mb-1 tracking-widest">Status Geral</p>
                <div className={cn(
                  "px-3 py-1.5 rounded-lg text-[9px] font-black uppercase border tracking-widest",
                  periodBalance >= 0 ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" : "bg-red-500/10 text-red-500 border-red-500/20"
                )}>
                  {periodBalance >= 0 ? "Superavit" : "Deficit"}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* LINHA DO TEMPO DA AGENDA */}
        <div className="space-y-8 relative pt-4">
          <div className="absolute left-[24px] lg:left-[31px] top-4 bottom-0 w-px bg-gradient-to-b from-primary/30 via-primary/10 to-transparent" />

          {Object.keys(groupedByDate).length === 0 ? (
            <div className="py-20 text-center space-y-4 opacity-50 animate-in zoom-in-95">
              <CalendarCheck className="w-16 h-16 mx-auto text-muted-foreground" strokeWidth={1.5} />
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Nenhum evento no período</p>
            </div>
          ) : (
            Object.entries(groupedByDate).map(([date, events]) => {
              const daysUntil = getDaysUntil(date);
              const isToday = daysUntil === 0;
              const isPast = daysUntil < 0;

              return (
                <div key={date} className="relative">
                  <div className="flex items-center gap-5 mb-4 group">
                    <div className={cn(
                      "w-12 h-12 lg:w-16 lg:h-16 rounded-[20px] flex flex-col items-center justify-center border-2 transition-all z-10 bg-background shadow-inner",
                      isPast ? "border-red-500/30 text-red-500 opacity-60" :
                      isToday ? "border-amber-500 text-amber-500 scale-110 shadow-[0_0_20px_rgba(245,158,11,0.2)]" :
                      "border-black/10 dark:border-white/10 text-foreground group-hover:border-primary/50"
                    )}>
                      <span className="text-[9px] lg:text-[10px] font-black uppercase leading-none mb-0.5">
                        {new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                      </span>
                      <span className="text-lg lg:text-2xl font-black leading-none tracking-tighter">
                        {new Date(date + 'T12:00:00').getDate()}
                      </span>
                    </div>

                    <div>
                      <h3 className={cn("font-black text-base lg:text-lg uppercase tracking-tight", isToday ? "text-amber-500" : "text-foreground")}>
                        {isToday ? 'Hoje' : formatDateShort(date)}
                      </h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        {isPast ? (
                          <span className="text-[9px] lg:text-[10px] font-black text-red-500 uppercase flex items-center gap-1 tracking-widest">
                            <AlertCircle size={10} /> Em Atraso ({Math.abs(daysUntil)} dias)
                          </span>
                        ) : (
                          <span className="text-[9px] lg:text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                            {isToday ? 'Vence Agora' : `Faltam ${daysUntil} dias`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="ml-16 lg:ml-20 space-y-3">
                    {events.map((ev: any) => (
                      <motion.div
                        key={`${ev.type}-${ev.id}`}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => handleEventClick(ev)}
                        className={cn(
                          "p-4 lg:p-5 rounded-[24px] border flex items-center justify-between transition-all group cursor-pointer shadow-sm",
                          "lg:hover:-translate-y-1 lg:hover:shadow-md", // Efeito Desktop
                          ev.type === 'income' ? "bg-emerald-500/5 border-emerald-500/20 hover:bg-emerald-500/10" :
                          ev.type === 'task' ? "bg-blue-500/5 border-blue-500/20 hover:bg-blue-500/10" :
                          isPast ? "bg-red-500/5 border-red-500/20 hover:bg-red-500/10" : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/5 hover:bg-black/10 dark:hover:bg-white/10"
                        )}
                      >
                        <div className="flex items-center gap-4">
                          <div className={cn(
                            "p-3 lg:p-3.5 rounded-xl shadow-inner",
                            ev.type === 'income' ? "bg-emerald-500/10 text-emerald-500" :
                            ev.type === 'task' ? "bg-blue-500/10 text-blue-500" :
                            isPast ? "bg-red-500/10 text-red-500" : "bg-black/10 dark:bg-white/10 text-muted-foreground"
                          )}>
                            <ev.icon size={20} strokeWidth={2.5} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <p className={cn("font-black text-xs lg:text-sm uppercase truncate", isPast ? "text-red-500" : ev.color)}>
                                {ev.title}
                              </p>
                              {ev.isRecurring && <RefreshCw size={10} className="text-emerald-500 animate-spin-slow" />}
                            </div>
                            <p className="text-[9px] lg:text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-1">
                              {ev.subtitle}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {ev.type === 'task' ? (
                            <div className="w-8 h-8 lg:w-10 lg:h-10 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500">
                              <Check size={16} strokeWidth={3} />
                            </div>
                          ) : (
                            <p className={cn("font-black text-sm lg:text-base tabular-nums", isPast ? "text-red-500" : ev.color)}>
                              {ev.type === 'income' ? '+' : ''}{formatDisplayValue(ev.value)}
                            </p>
                          )}
                          <ChevronRight className="w-4 h-4 text-zinc-500 group-hover:text-primary transition-colors" />
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - DASHBOARD FINANCEIRO */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] shrink-0 sticky top-8 h-fit space-y-6">
        
        {/* Painel Mestre de Diagnóstico */}
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <Activity size={16} className="text-primary"/> Diagnóstico ({selectedFilter === 'all' ? 'Geral' : `${selectedFilter} Dias`})
           </h3>

           <div className="space-y-4">
              <div className="flex justify-between items-center bg-emerald-500/5 p-4 rounded-2xl border border-emerald-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-500"><TrendingUp size={16} /></div>
                  <span className="text-xs font-bold text-emerald-500 uppercase tracking-widest">A Receber</span>
                </div>
                <span className="text-sm font-black text-emerald-500">{formatDisplayValue(stats.income)}</span>
              </div>

              <div className="flex justify-between items-center bg-red-500/5 p-4 rounded-2xl border border-red-500/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-red-500/10 rounded-xl text-red-500"><CreditCard size={16} /></div>
                  <span className="text-xs font-bold text-red-500 uppercase tracking-widest">A Pagar</span>
                </div>
                <span className="text-sm font-black text-red-500">{formatDisplayValue(stats.expense)}</span>
              </div>
              
              <div className="h-px bg-white/5 w-full my-4" />

              {/* Saldo Final Projetado */}
              <div className={cn(
                "flex flex-col justify-center items-center p-6 rounded-2xl border",
                periodBalance >= 0 ? "bg-primary/10 border-primary/20" : "bg-red-500/10 border-red-500/20"
              )}>
                 <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-2">Sobras do Período</p>
                 <span className={cn("text-3xl font-black", periodBalance >= 0 ? "text-primary" : "text-red-500")}>
                   {periodBalance >= 0 ? '+' : '-'}{formatDisplayValue(periodBalance)}
                 </span>
              </div>
           </div>
        </div>

        {/* Card Adicional de Engajamento */}
        <div className="bg-blue-500/5 border border-blue-500/10 rounded-[32px] p-6 shadow-sm flex items-center justify-between">
           <div>
             <p className="text-xs font-black text-blue-500 uppercase tracking-widest">Missões Pendentes</p>
             <p className="text-[10px] font-bold text-muted-foreground uppercase mt-1">Neste período</p>
           </div>
           <div className="w-12 h-12 bg-blue-500/20 rounded-2xl flex items-center justify-center">
             <span className="text-xl font-black text-blue-500">{stats.tasks}</span>
           </div>
        </div>
      </div>

    </div>
  );
}
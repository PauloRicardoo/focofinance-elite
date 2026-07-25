// src/features/home/HomePage.tsx
// ============================================================================
// VERSÃO ELITE V33.0 — DASHBOARD CROSS-PLATFORM (WEB & MOBILE)
// FOCO: REMOÇÃO DA BARRA DUPLA + NOVO PAINEL DE SAÚDE FINANCEIRA NO PC
// ============================================================================

import { useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import {
  Calendar, Settings, ArrowRightLeft, DollarSign,
  StickyNote, ListTodo, Users, Check, Sparkles, Zap, Clock,
  Trophy, PieChart, CheckCircle2, ChevronRight, TrendingUp, TrendingDown, Activity
} from 'lucide-react';

// --- ARQUITETURA DE ESTADO ---
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useTaskStore } from '@/features/tasks/store/useTaskStore';
import { useNoteStore } from '@/features/notes/store/useNoteStore';
import { formatCurrency, getDaysUntil } from '@/core/utils/helpers';
import { playSound, playClick } from '@/lib/sounds'; 
import { cn } from '@/lib/utils';
import { XP_CONFIG } from '@/core/config/xp'; 

// --- COMPONENTES DE INTERFACE ---
import { SalaryWarning } from '@/components/SalaryWarning';
import { PromotionsCarousel } from '@/components/promotions/PromotionsCarousel';
import { AvatarWithOverlay } from '@/components/AvatarWithOverlay';
import { PullToRefresh } from '@/components/layout/PullToRefresh';

export default function HomePage() {
  const navigate = useNavigate();

  const { user, debts, incomes, expenses, fixedExpenses, addXP } = useFinanceStore();
  const { activeGroupId } = useCoupleStore();
  const { tasks, toggleTask } = useTaskStore();
  const { notes } = useNoteStore();

  const handleCompleteTask = useCallback((id: string) => {
    playSound('success');
    toggleTask(id);
    addXP(15);
  }, [toggleTask, addXP]);

  const metrics = useMemo(() => {
    const m = new Date().getMonth();
    const y = new Date().getFullYear();

    const baseIn = Number(user.salary || 0);
    const bonusIn = incomes.filter(i => {
      const d = new Date(i.date);
      return i.isRecurring || (d.getMonth() === m && d.getFullYear() === y);
    }).reduce((acc, curr) => acc + Number(curr.amount), 0);

    const totalIn = baseIn + bonusIn;

    const personalFixed = fixedExpenses.filter(e => !(e as any).isShared).reduce((acc, curr) => acc + Number(curr.amount), 0);
    const sharedFixed = fixedExpenses.filter(e => (e as any).isShared).reduce((acc, curr) => acc + Number(curr.amount), 0);

    const personalVar = expenses.filter(e => new Date(e.date).getMonth() === m && !(e as any).isShared).reduce((acc, curr) => acc + Number(curr.amount), 0);
    const sharedVar = expenses.filter(e => new Date(e.date).getMonth() === m && (e as any).isShared).reduce((acc, curr) => acc + Number(curr.amount), 0);

    const personalDebtOut = debts.filter(d => !d.isShared).reduce((acc, d) => {
      return acc + (d.installments || []).filter(i => i.status !== 'paid' && new Date(i.dueDate).getMonth() === m).reduce((s, i) => s + Number(i.value), 0);
    }, 0);
    
    const sharedDebtOut = debts.filter(d => d.isShared).reduce((acc, d) => {
      return acc + (d.installments || []).filter(i => i.status !== 'paid' && new Date(i.dueDate).getMonth() === m).reduce((s, i) => s + Number(i.value), 0);
    }, 0);

    const personalTotalOut = personalFixed + personalVar + personalDebtOut;
    const sharedTotalOut = sharedFixed + sharedVar + sharedDebtOut;
    
    const totalOut = personalTotalOut + sharedTotalOut;
    const globalBalance = totalIn - totalOut;

    const meuSaldo = totalIn - personalTotalOut - (sharedTotalOut / 2);
    const despesasCasalPendente = sharedTotalOut;

    return {
      totalIn, 
      totalOut, 
      balance: globalBalance,
      meuSaldo,
      despesasCasal: despesasCasalPendente,
      debtPower: totalIn > 0 ? ((totalOut) / totalIn) * 100 : 0,
      savings: totalIn - totalOut
    };
  }, [user.salary, incomes, expenses, fixedExpenses, debts]);

  const xpProgress = useMemo(() => {
    const currentLevel = user.level || 1;
    const currentXP = user.xp || 0;
    const xpBase = XP_CONFIG?.BASE_XP || 100;
    const multiplier = XP_CONFIG?.MULTIPLIER || 1.5;
    const xpForNextLevel = Math.floor(xpBase * Math.pow(multiplier, currentLevel - 1));
    if (xpForNextLevel <= 0) return 0; 
    
    const percentage = (currentXP / xpForNextLevel) * 100;
    return Math.min(Math.max(percentage, 0), 100);
  }, [user.level, user.xp]);

  const mural = useMemo(() => {
    const today = new Date(); today.setHours(0,0,0,0);
    const limit = new Date(); limit.setDate(today.getDate() + 7);

    const debtItems = debts.flatMap(d => (d.installments || [])
      .filter(i => i.status !== 'paid' && new Date(i.dueDate) >= today && new Date(i.dueDate) <= limit)
      .map(i => ({ id: i.id, pId: d.id, title: d.name, val: i.value, date: i.dueDate, type: 'debt' as const }))
    );

    const taskItems = tasks.filter(t => !t.completed && t.date && new Date(t.date) >= today && new Date(t.date) <= limit)
      .map(t => ({ id: t.id, pId: t.id, title: t.title, val: 0, date: t.date!, type: 'task' as const }));

    return [...debtItems, ...taskItems].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [debts, tasks]);

  return (
    // 🔥 CORREÇÃO 1: Removido o min-h-[100dvh] que causava a barra dupla.
    <div className="relative bg-transparent">
      <PullToRefresh>
        <div className="pb-32 pt-2 px-4 max-w-lg lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:items-start lg:pt-8">

          {/* ===================================================== */}
          {/* COLUNA ESQUERDA (PC) / TOPO (MOBILE) */}
          {/* ===================================================== */}
          <div className="flex-1 w-full space-y-6">

            <header className="flex items-center justify-between pt-4 lg:pt-0 px-1">
              <div className="flex items-center gap-3">
                <AvatarWithOverlay size="lg" showLevel={false} /> 
                <div className="min-w-0">
                  <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mb-0.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Online
                  </p>
                  <h1 className="text-xl font-black text-white uppercase truncate max-w-[160px] sm:max-w-[220px]">
                    {user.name || 'USUÁRIO'}
                  </h1>
                </div>
              </div>
              <button onClick={() => { playClick(); navigate('/settings'); }} className="p-3 bg-zinc-900/80 rounded-2xl text-zinc-400 border border-white/5 hover:text-white active:scale-95 transition-all shadow-md">
                <Settings size={20} />
              </button>
            </header>

            <section className="px-1 space-y-2">
              <div className="flex justify-between items-end">
                <div className="flex items-center gap-2">
                  <Trophy size={14} className="text-primary opacity-90" />
                  <span className="text-[10px] font-bold text-white uppercase tracking-widest">Nível {user.level || 1}</span>
                </div>
                <span className="text-[9px] font-bold text-zinc-500 tabular-nums">{Math.floor(xpProgress)}%</span>
              </div>
              <div className="h-1.5 bg-black/40 rounded-full overflow-hidden border border-white/5">
                <motion.div 
                  initial={{ width: 0 }} 
                  animate={{ width: `${xpProgress}%` }} 
                  transition={{ duration: 1.5, ease: "easeOut" }}
                  className="h-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)] rounded-full" 
                />
              </div>
            </section>

            <section className="p-6 sm:p-8 rounded-[32px] bg-white shadow-[0_10px_40px_rgba(0,0,0,0.5)] relative overflow-hidden">
              <div className="relative z-10 space-y-6">
                <div className="flex justify-between items-start">
                  {activeGroupId ? (
                    <div className="w-full grid grid-cols-2 gap-4 items-center">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                           <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                           <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest truncate">Meu Saldo</p>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tighter truncate">
                          {formatCurrency(metrics.meuSaldo, 'pt-BR', 'BRL')}
                        </h2>
                      </div>
                      <div className="pl-4 border-l border-zinc-200 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                           <Users size={10} className="text-pink-500" />
                           <p className="text-[8px] font-bold text-pink-500 uppercase tracking-widest truncate">Casal</p>
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-black text-black tracking-tighter truncate">
                          {formatCurrency(metrics.despesasCasal, 'pt-BR', 'BRL')}
                        </h2>
                      </div>
                    </div>
                  ) : (
                    <div>
                      <p className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1">Disponível Estimado</p>
                      <h2 className="text-4xl sm:text-5xl font-black text-black tracking-tighter">
                        {formatCurrency(metrics.balance, 'pt-BR', 'BRL')}
                      </h2>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-4 bg-zinc-100 rounded-2xl space-y-1">
                    <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Minhas Entradas</p>
                    <p className="text-lg font-black text-black truncate">{formatCurrency(metrics.totalIn, 'pt-BR', 'BRL')}</p>
                  </div>
                  <div className="p-4 bg-zinc-100 rounded-2xl space-y-1">
                    <p className="text-[8px] font-bold text-zinc-500 uppercase tracking-widest">Comprometido</p>
                    <p className="text-lg font-black text-black truncate">{formatCurrency(metrics.totalOut, 'pt-BR', 'BRL')}</p>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[9px] font-bold text-zinc-500 uppercase tracking-wider mb-2">
                    <span>Risco de Fluxo</span>
                    <span className={metrics.debtPower > 75 ? 'text-red-500 animate-pulse' : 'text-zinc-500'}>{Math.round(metrics.debtPower)}%</span>
                  </div>
                  <div className="h-2 bg-zinc-200 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }} 
                      animate={{ width: `${Math.min(metrics.debtPower, 100)}%` }} 
                      className={cn("h-full rounded-full transition-colors duration-500", metrics.debtPower > 75 ? 'bg-red-500' : 'bg-zinc-800')} 
                    />
                  </div>
                  <p className="text-[8px] font-bold text-zinc-400 uppercase mt-2 tracking-widest text-center">
                    Fechamento: Dia {user.salaryDay}
                  </p>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3">
              <motion.button 
                whileTap={{ scale: 0.95 }} 
                onClick={() => { playClick(); navigate('/notes'); }} 
                className="p-4 sm:p-5 rounded-[24px] bg-zinc-900/60 border border-white/5 text-left space-y-3 group hover:bg-white/5 transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <StickyNote size={22} />
                </div>
                <div>
                  <h4 className="text-white font-bold text-xs uppercase tracking-wider">Notas</h4>
                  <p className="text-[9px] text-zinc-500 font-medium uppercase mt-0.5">{notes.length} Insights</p>
                </div>
              </motion.button>

              <motion.button 
                whileTap={{ scale: 0.95 }} 
                onClick={() => { playClick(); navigate('/tasks'); }} 
                className="p-4 sm:p-5 rounded-[24px] bg-zinc-900/60 border border-white/5 text-left space-y-3 group hover:bg-white/5 transition-all"
              >
                <div className="w-12 h-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-400">
                  <ListTodo size={22} />
                </div>
                <div>
                  <h4 className="text-white font-bold text-xs uppercase tracking-wider">Tarefas</h4>
                  <p className="text-[9px] text-zinc-500 font-medium uppercase mt-0.5">{tasks.filter(t => !t.completed).length} Pendentes</p>
                </div>
              </motion.button>
            </div>

          </div>

          {/* ===================================================== */}
          {/* COLUNA DIREITA (PC) / BAIXO (MOBILE) */}
          {/* ===================================================== */}
          <div className="w-full lg:w-[400px] xl:w-[450px] shrink-0 space-y-6">
             
            {/* 🔥 NOVO: PAINEL DE SAÚDE FINANCEIRA */}
            <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 space-y-5 shadow-lg backdrop-blur-md">
              <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400 flex items-center gap-2">
                <Activity size={16} className="text-primary"/> Visão Geral do Mês
              </h3>
              
              <div className="space-y-4">
                <div className="flex justify-between items-center bg-zinc-950/50 p-4 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-emerald-500/10 rounded-xl text-emerald-500"><TrendingUp size={16} /></div>
                    <span className="text-sm font-medium text-zinc-300">Ganhos</span>
                  </div>
                  <span className="text-sm font-black text-emerald-500">{formatCurrency(metrics.totalIn, 'pt-BR', 'BRL')}</span>
                </div>

                <div className="flex justify-between items-center bg-zinc-950/50 p-4 rounded-2xl border border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-red-500/10 rounded-xl text-red-500"><TrendingDown size={16} /></div>
                    <span className="text-sm font-medium text-zinc-300">Gastos</span>
                  </div>
                  <span className="text-sm font-black text-red-500">{formatCurrency(metrics.totalOut, 'pt-BR', 'BRL')}</span>
                </div>

                <div className="flex justify-between items-center bg-primary/10 p-4 rounded-2xl border border-primary/20">
                  <span className="text-sm font-black text-primary uppercase tracking-widest">Balanço</span>
                  <span className="text-sm font-black text-primary">{formatCurrency(metrics.savings, 'pt-BR', 'BRL')}</span>
                </div>
              </div>
            </div>

            <PromotionsCarousel />

            <section className="space-y-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 bg-primary/10 rounded-lg text-primary"><Zap size={14} /></div>
                  <h3 className="font-bold text-xs uppercase tracking-widest text-zinc-400">Mural de Controle</h3>
                </div>
                <button onClick={() => { playClick(); navigate('/calendar'); }} className="text-[9px] font-bold text-primary uppercase tracking-widest hover:underline decoration-primary/30 transition-all">Agenda 360</button>
              </div>

              <div className="space-y-3">
                <LayoutGroup>
                  <AnimatePresence mode='popLayout'>
                    {mural.length === 0 ? (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="py-10 text-center border border-dashed border-white/10 rounded-3xl bg-zinc-900/20">
                        <Sparkles size={28} className="mx-auto mb-2 text-zinc-600" />
                        <p className="text-[9px] font-bold uppercase tracking-widest text-zinc-500">Radar Limpo</p>
                      </motion.div>
                    ) : (
                      mural.slice(0, 4).map((item, idx) => (
                        <motion.div
                          layout
                          key={`${item.type}-${item.id}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ delay: idx * 0.05 }}
                          onClick={() => { playClick(); navigate(item.type === 'debt' ? `/debts?highlight=${item.pId}` : '/tasks'); }}
                          className={cn(
                            "p-4 rounded-[24px] border flex items-center justify-between active:scale-[0.98] transition-all cursor-pointer",
                            item.type === 'debt' ? "bg-zinc-900/80 border-white/5" : "bg-blue-500/5 border-blue-500/20 hover:bg-blue-500/10"
                          )}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={cn(
                              "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                              item.type === 'debt' ? "bg-zinc-800 text-zinc-400" : "bg-blue-500/20 text-blue-400"
                            )}>
                              {item.type === 'debt' ? <DollarSign size={18} /> : <CheckCircle2 size={18} />}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-bold text-xs text-white uppercase tracking-wider truncate max-w-[130px] sm:max-w-[200px]">{item.title}</h4>
                              <div className="flex items-center gap-1.5 mt-1">
                                <Clock size={10} className="text-zinc-500" />
                                <p className={cn("text-[8px] font-bold uppercase tracking-widest", getDaysUntil(item.date) <= 1 ? "text-red-500" : "text-zinc-500")}>
                                  {getDaysUntil(item.date) === 0 ? 'Vence Hoje' : `Vence em ${getDaysUntil(item.date)} dias`}
                                </p>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                             {item.type === 'debt' ? (
                               <p className="text-xs font-black text-white">{formatCurrency(item.val, 'pt-BR', 'BRL')}</p>
                             ) : (
                               <button 
                                 onClick={(e) => { e.stopPropagation(); handleCompleteTask(item.id); }}
                                 className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center text-blue-500 hover:bg-blue-500 hover:text-white transition-all"
                               >
                                 <Check size={16} strokeWidth={3} />
                               </button>
                             )}
                             {item.type === 'debt' && <ChevronRight size={16} className="text-zinc-600" />}
                          </div>
                        </motion.div>
                      ))
                    )}
                  </AnimatePresence>
                </LayoutGroup>
              </div>
            </section>

            <div className="grid grid-cols-2 gap-3 pt-2 lg:pt-0">
              <Link to="/reports" onClick={() => playClick()} className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 flex items-center justify-center gap-2 active:scale-95 transition-all hover:bg-white/5">
                <PieChart size={16} className="text-primary" />
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Análise</span>
              </Link>
              <Link to="/fixed-expenses" onClick={() => playClick()} className="p-4 rounded-2xl bg-zinc-900/60 border border-white/5 flex items-center justify-center gap-2 active:scale-95 transition-all hover:bg-white/5">
                <ArrowRightLeft size={16} className="text-primary" />
                <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-widest">Fixos</span>
              </Link>
            </div>
          </div>

        </div>
      </PullToRefresh>

      <SalaryWarning />
    </div>
  );
}
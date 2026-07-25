// src/features/savings/SavingsPage.tsx
// ============================================================================
// METAS E GUARDAR ELITE V32.0 — DASHBOARD DE PATRIMÔNIO (PC & MOBILE)
// FOCO: PAINEL LATERAL DE WEALTH MANAGEMENT, MÉTRICAS E GLOW EFFECTS
// ============================================================================

import React, { useMemo, useState } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useSavingsStore } from '@/core/store/useSavingsStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { formatCurrency, generateId } from '@/core/utils/helpers';
import { SAVINGS_CATEGORIES, SavingsCategory } from '@/core/types/savings';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  PiggyBank, Plus, Target, TrendingUp, Users, Trash2, DollarSign, 
  Car, Plane, Home, GraduationCap, Laptop, Gift, Heart, AlertTriangle, 
  Calendar, Info, ChevronDown, ChevronUp, Edit2, Loader2,
  PieChart, Trophy, Rocket
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import type { CoupleGoal, MemberPayment, MemberRole } from '@/features/couple/types';
import { auth } from '@/core/services/firebase';
import { playSound, playClick } from '@/lib/sounds'; 
import { motion, AnimatePresence } from 'framer-motion'; 

// ============================================================================
// 🛠️ CONFIGURAÇÕES E HELPER FUNCTIONS
// ============================================================================

const SAVINGS_ICONS: Record<string, any> = {
  viagem: Plane, veiculo: Car, carro: Car, imovel: Home, casa: Home,
  estudo: GraduationCap, educacao: GraduationCap, eletronicos: Laptop,
  eletronico: Laptop, reserva: AlertTriangle, emergencia: AlertTriangle,
  lazer: Gift, casamento: Heart, investimento: TrendingUp, outros: Target
};

type UnifiedGoal = {
  id: string; name: string; targetAmount: number; currentAmount: number;
  category: string; isShared: boolean; goalDate?: string; monthlyTarget?: number;
};

type CoupleGoalExt = CoupleGoal & { category?: string; goalDate?: string; monthlyTarget?: number };

const safeNumber = (v: unknown, fallback = 0) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const getCoupleGoalTarget = (g: CoupleGoalExt) => safeNumber(g.targetAmount ?? (g as any).target, 0);
const getCoupleGoalCurrent = (g: CoupleGoalExt) => safeNumber(g.savedAmount ?? g.currentAmount ?? (g as any).saved ?? (g as any).currentAmount, 0);

// ============================================================================
// 🏠 COMPONENTE PRINCIPAL: SAVINGS PAGE ELITE
// ============================================================================

export default function SavingsPage() {
  const { settings, checkAchievements } = useFinanceStore();
  
  const { goals: personalGoals, addGoal, updateGoal: updatePersonalGoal, deleteGoal, addDeposit } = useSavingsStore();
  const { activeGroupId, groupData, myRole, addGoal: addCoupleGoal, updateGoal: updateCoupleGoal } = useCoupleStore();

  const isCoupleEnabled = Boolean(activeGroupId && groupData);

  const sharedGoals: UnifiedGoal[] = useMemo(() => {
    const goals = (groupData?.goals || []) as CoupleGoalExt[];
    return goals.map((g) => ({
      id: String(g.id), name: String(g.name || 'META COMPARTILHADA'),
      targetAmount: getCoupleGoalTarget(g), currentAmount: getCoupleGoalCurrent(g),
      category: String(g.category || 'outros'), isShared: true, goalDate: g.goalDate, monthlyTarget: g.monthlyTarget
    }));
  }, [groupData]);

  const unifiedPersonalGoals: UnifiedGoal[] = useMemo(() => {
    return (personalGoals || []).map((g: any) => ({
      id: String(g.id), name: String(g.name ?? 'META PESSOAL'),
      targetAmount: safeNumber(g.targetAmount, 0), currentAmount: safeNumber(g.currentAmount ?? g.savedAmount, 0),
      category: String(g.category ?? 'outros'), isShared: false, goalDate: g.goalDate, monthlyTarget: g.monthlyTarget
    }));
  }, [personalGoals]);

  const allGoals: UnifiedGoal[] = useMemo(() => [...unifiedPersonalGoals, ...sharedGoals].sort((a, b) => {
    // Organiza para que metas concluídas fiquem no fim da lista
    const aComplete = a.currentAmount >= a.targetAmount - 0.01;
    const bComplete = b.currentAmount >= b.targetAmount - 0.01;
    if (aComplete && !bComplete) return 1;
    if (!aComplete && bComplete) return -1;
    return 0;
  }), [unifiedPersonalGoals, sharedGoals]);

  // 🔥 CÁLCULOS AVANÇADOS PARA O PAINEL DE PATRIMÔNIO (PC)
  const stats = useMemo(() => {
    let totalTarget = 0;
    let totalSaved = 0;
    let completed = 0;
    let active = 0;

    allGoals.forEach(g => {
      const cur = safeNumber(g.currentAmount, 0);
      const tgt = safeNumber(g.targetAmount, 0);
      totalSaved += cur;
      totalTarget += tgt;
      if (tgt > 0 && cur >= tgt - 0.01) completed++;
      else active++;
    });

    const globalProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;

    return { totalSaved, totalTarget, completed, active, globalProgress };
  }, [allGoals]);

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDepositModalOpen, setIsDepositModalOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<UnifiedGoal | null>(null);
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [depositWho, setDepositWho] = useState<MemberRole>('owner');
  const [depositAmount, setDepositAmount] = useState('');
  
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false); 

  const [formData, setFormData] = useState({
    name: '', targetAmount: '', goalDate: '', category: 'outros' as SavingsCategory, isShared: false
  });

  const resetCreate = () => {
    setFormData({ name: '', targetAmount: '', goalDate: '', category: 'outros', isShared: false });
    setEditingGoalId(null);
  };

  const openEditModal = (goal: UnifiedGoal) => {
    playClick();
    setEditingGoalId(goal.id);
    setFormData({
      name: goal.name,
      targetAmount: String(goal.targetAmount),
      goalDate: goal.goalDate || '',
      category: goal.category as SavingsCategory,
      isShared: goal.isShared
    });
    setIsAddModalOpen(true);
  };

  const handleCreateGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; 

    if (!formData.name || !formData.targetAmount) {
      playSound('error' as any);
      return toast.error('Preencha os dados obrigatórios');
    }

    const target = parseFloat(formData.targetAmount.replace(',', '.'));
    if (!Number.isFinite(target) || target <= 0) {
      playSound('error' as any);
      return toast.error('Valor alvo inválido');
    }

    setIsSubmitting(true);

    try {
      if (editingGoalId) {
        if (formData.isShared) {
          if (!isCoupleEnabled) throw new Error('Ative o Modo Casal primeiro');
          updateCoupleGoal(editingGoalId, {
            name: formData.name, targetAmount: Number(target.toFixed(2)),
            category: formData.category, goalDate: formData.goalDate || undefined
          });
          toast.success('Sonho do casal ajustado! 👩‍❤️‍👨');
        } else {
          updatePersonalGoal(editingGoalId, {
            name: formData.name, targetAmount: target,
            category: formData.category, goalDate: formData.goalDate || undefined
          } as any);
          toast.success('Meta pessoal atualizada! 🎯');
        }
      } else {
        if (formData.isShared) {
          if (!isCoupleEnabled) throw new Error('Ative o Modo Casal primeiro!');
          const newSharedGoal: any = {
            id: generateId(), name: formData.name, targetAmount: Number(target.toFixed(2)),
            savedAmount: 0, isShared: true, contributions: [], status: 'active',
            createdAt: new Date().toISOString(), category: formData.category, goalDate: formData.goalDate || undefined 
          };
          addCoupleGoal(newSharedGoal).catch(() => toast.error('Falha de conexão com a Nuvem.'));
          toast.success('Meta do casal criada! 👩‍❤️‍👨');
        } else {
          addGoal({ name: formData.name, targetAmount: target, category: formData.category, goalDate: formData.goalDate || undefined } as any);
          toast.success('Nova Meta Pessoal no radar! 🎯');
        }
      }

      playSound('success'); 
      setIsAddModalOpen(false);
      resetCreate();
    } catch (err: any) {
      playSound('error' as any);
      toast.error(err.message || 'Erro inesperado.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDepositModal = (goal: UnifiedGoal) => {
    playClick(); 
    setSelectedGoal(goal);
    setDepositWho(myRole === 'guest' ? 'guest' : 'owner');
    setDepositAmount('');
    setIsDepositModalOpen(true);
  };

  const closeDepositModal = () => {
    playClick();
    setIsDepositModalOpen(false);
    setDepositAmount('');
    setSelectedGoal(null);
  };

  const handleDeposit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGoal || !depositAmount) return;

    const amount = parseFloat(depositAmount.replace(',', '.'));
    if (!Number.isFinite(amount) || amount <= 0) {
      playSound('error' as any);
      return toast.error('Valor inválido');
    }

    if (selectedGoal.isShared) {
      if (!isCoupleEnabled || !groupData) return toast.error('Casal não está ativo');
      const rawGoal = (groupData.goals || []).find((g) => String(g.id) === String(selectedGoal.id)) as CoupleGoalExt | undefined;
      if (!rawGoal) return toast.error('Meta não encontrada');

      const currentSaved = getCoupleGoalCurrent(rawGoal);
      const newSaved = Number((currentSaved + amount).toFixed(2));
      const payerUid = depositWho === 'owner' ? groupData.owner?.uid : groupData.guest?.uid;
      const fallbackUid = auth.currentUser?.uid || groupData.owner?.uid || payerUid || 'unknown';

      const payment: MemberPayment = {
        id: generateId(), memberUid: payerUid || fallbackUid, role: depositWho,
        amount: Number(amount.toFixed(2)), createdAt: new Date().toISOString(), generatesCredit: false, referenceId: selectedGoal.id
      };

      const currentContribArr = Array.isArray(rawGoal.contributions) ? rawGoal.contributions : [];
      const newContribArr = [...currentContribArr, payment];
      const targetAmount = getCoupleGoalTarget(rawGoal);
      const isCompleted = targetAmount > 0 ? newSaved >= targetAmount - 0.01 : false;

      try {
        await updateCoupleGoal(selectedGoal.id, { savedAmount: newSaved, contributions: newContribArr, status: isCompleted ? 'completed' : 'active' });
        toast.success('Depósito do casal sincronizado!');
        if(isCompleted) playSound('levelup' as any); else playSound('success');
      } catch (err) { toast.error('Erro ao depositar'); }
      
    } else {
      addDeposit(selectedGoal.id, amount, 'Depósito Rápido');
      const isCompleted = (selectedGoal.currentAmount + amount) >= selectedGoal.targetAmount;
      if(isCompleted) playSound('levelup' as any); else playSound('success');
      toast.success('Dinheiro guardado no cofre!');
    }

    checkAchievements(); 
    closeDepositModal();
  };

  const handleDelete = async (goal: UnifiedGoal) => {
    if (!confirm('Atenção: Deseja excluir esta meta permanentemente?')) return;
    if (goal.isShared) {
      playSound('error' as any);
      toast.error('Remova metas compartilhadas na aba Casal.');
      return;
    }
    deleteGoal(goal.id);
    playSound('delete' as any); 
    toast.success('Meta removida do radar.');
  };

  const formatDisplayValue = (val: number) => {
    if (settings.privacyMode) return 'R$ ••••';
    return formatCurrency(val, settings.locale, settings.currency);
  };

  return (
    // 🔥 ESTRUTURA GLOBAL: Grid Flexível para dividir entre Conteúdo e Painel (Dashboard PC)
    <div className="min-h-screen bg-background pb-32 animate-in fade-in duration-500 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER ELITE */}
        <header className="pt-8 lg:pt-0 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-primary/10 rounded-[20px] shadow-inner">
              <PiggyBank className="w-6 h-6 lg:w-8 lg:h-8 text-primary" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-black text-foreground uppercase tracking-tighter leading-none italic">
                Cofres
              </h1>
              <p className="text-[10px] lg:text-xs text-muted-foreground font-bold uppercase tracking-[0.2em] mt-1">
                Foco no Objetivo {isCoupleEnabled && <span className="text-pink-500 ml-1">• Sincronizado</span>}
              </p>
            </div>
          </div>
          <Button
            onClick={() => { playClick(); resetCreate(); setIsAddModalOpen(true); }}
            size="icon"
            className="h-12 w-12 lg:h-14 lg:w-14 rounded-[20px] bg-primary hover:bg-primary/90 text-black shadow-[0_10px_30px_rgba(var(--primary),0.3)] transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={3.5} />
          </Button>
        </header>

        {/* CARD MESTRE DE PATRIMÔNIO (MOBILE) - Oculto no PC pois vai para a barra lateral */}
        <div className="block lg:hidden">
          <div className="glass-card p-6 border-b-4 border-b-emerald-500 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-[32px] relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 p-4 opacity-10 pointer-events-none"><TrendingUp size={80} strokeWidth={3} className="text-emerald-500" /></div>
            <div className="relative z-10">
              <div className="flex items-center gap-2 mb-1.5">
                <TrendingUp className="w-4 h-4 text-emerald-500" strokeWidth={3} />
                <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Patrimônio Acumulado</span>
              </div>
              <p className="font-black text-4xl text-foreground tracking-tighter">
                {formatDisplayValue(stats.totalSaved)}
              </p>
            </div>
          </div>
        </div>

        {/* LISTA DE METAS ELITE EM GRID (2 Colunas no PC) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 pt-2">
          {allGoals.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 opacity-60 space-y-4 animate-in zoom-in-95 col-span-full">
              <div className="w-24 h-24 bg-zinc-900 rounded-[32px] flex items-center justify-center border border-white/5 shadow-inner">
                <Target className="w-12 h-12 text-muted-foreground" />
              </div>
              <div className="text-center">
                <p className="text-sm font-black text-muted-foreground uppercase tracking-widest">Nenhum sonho no radar</p>
                <p className="text-[10px] text-muted-foreground mt-2 font-bold uppercase italic">Crie um cofre para começar a poupar.</p>
              </div>
            </div>
          ) : (
            allGoals.map((goal) => {
              const current = safeNumber(goal.currentAmount, 0);
              const target = Math.max(1, safeNumber(goal.targetAmount, 1));
              const progress = (current / target) * 100;
              const missing = Math.max(0, target - current);
              const safeCategory = goal.category?.toLowerCase() || 'outros';
              const Icon = SAVINGS_ICONS[safeCategory] || Target;
              const isExpanded = expandedGoalId === goal.id;
              const isCompleted = current >= target - 0.01;

              return (
                <div
                  key={goal.id}
                  className={cn(
                    'glass-card overflow-hidden transition-all duration-300 border-l-4 rounded-[28px] shadow-sm flex flex-col justify-between relative',
                    // Hover Effects Premium para PC
                    'lg:hover:-translate-y-1 lg:hover:shadow-xl',
                    goal.isShared ? 'border-amber-500' : 'border-primary',
                    isCompleted ? 'border-emerald-500 bg-emerald-500/5 shadow-[0_5px_20px_rgba(16,185,129,0.1)]' : 'bg-background hover:shadow-lg'
                  )}
                >
                  <div 
                    className="p-5 cursor-pointer active:scale-[0.99] transition-transform h-full flex flex-col justify-between" 
                    onClick={() => { playClick(); setExpandedGoalId(isExpanded ? null : goal.id); }}
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={cn(
                          'p-3.5 rounded-[20px] shadow-inner shrink-0', 
                          isCompleted ? 'bg-emerald-500/20 text-emerald-500' : goal.isShared ? 'bg-amber-500/10 text-amber-500' : 'bg-primary/10 text-primary'
                        )}>
                          <Icon className="w-6 h-6" strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0">
                          <h3 className={cn("font-black text-sm uppercase tracking-tight flex items-center gap-2 truncate", isCompleted ? "text-emerald-500" : "text-foreground")}>
                            <span className="truncate">{goal.name}</span>
                            {goal.isShared && <Users className="w-3.5 h-3.5 text-amber-500 shrink-0" />}
                          </h3>
                          <p className="text-[9px] font-bold uppercase text-muted-foreground mt-1">
                            {goal.goalDate ? (
                              <span className="flex items-center gap-1.5">
                                <Calendar className="w-3 h-3 text-zinc-500" /> Até {new Date(goal.goalDate).toLocaleDateString()}
                              </span>
                            ) : 'Sem prazo definido'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0 pl-2">
                        <p className={cn("font-black text-lg tracking-tighter leading-none", isCompleted ? "text-emerald-500" : "text-foreground")}>
                          {formatDisplayValue(current)}
                        </p>
                        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground mt-1.5">
                          Alvo: {formatDisplayValue(target)}
                        </p>
                      </div>
                    </div>

                    <div className="mt-auto">
                      {/* Sub-texto de incentivo */}
                      <div className="flex justify-between text-[8px] font-black uppercase tracking-widest text-zinc-500 mb-1.5 px-1">
                        <span>{isCompleted ? 'Concluído!' : `Falta ${formatDisplayValue(missing)}`}</span>
                        <span className={isCompleted ? 'text-emerald-500' : 'text-zinc-400'}>{Math.floor(progress)}%</span>
                      </div>
                      
                      {/* Barra de Progresso com Glow */}
                      <div className="w-full h-2.5 bg-black/10 dark:bg-white/5 rounded-full overflow-hidden border border-black/5 dark:border-white/5 relative">
                        <div
                          className={cn(
                            'h-full transition-all duration-1000 ease-out relative',
                            isCompleted ? 'bg-emerald-500' : goal.isShared ? 'bg-amber-500' : 'bg-primary'
                          )}
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        >
                          {/* Efeito de brilho interno na barra */}
                          <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/30" />
                        </div>
                      </div>

                      {/* ALERTA DE DEPÓSITO MENSAL SUGERIDO */}
                      {!isCompleted && goal.monthlyTarget && goal.monthlyTarget > 0 && (
                        <div className="mt-3 flex items-center gap-2 p-2.5 rounded-xl bg-primary/5 border border-primary/10">
                          <Info className="w-4 h-4 text-primary shrink-0" />
                          <p className="text-[9px] font-bold text-foreground uppercase tracking-widest leading-tight">
                            Meta ideal: <span className="font-black text-primary border-b border-primary/30">{formatDisplayValue(goal.monthlyTarget)}/mês</span>
                          </p>
                        </div>
                      )}
                    </div>

                    {/* AÇÕES EXPANSÍVEIS */}
                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                          className="mt-4 pt-4 border-t border-black/5 dark:border-white/5 flex gap-3 overflow-hidden"
                        >
                          {!isCompleted && (
                            <Button
                              onClick={(ev) => { ev.stopPropagation(); openDepositModal(goal); }}
                              className={cn(
                                "flex-1 h-12 text-[10px] font-black uppercase tracking-widest text-black shadow-lg rounded-[20px] transition-all",
                                goal.isShared ? "bg-amber-500 hover:bg-amber-600" : "bg-emerald-500 hover:bg-emerald-600"
                              )}
                            >
                              <DollarSign className="w-4 h-4 mr-2" strokeWidth={3} /> Depositar
                            </Button>
                          )}
                          
                          <Button
                              onClick={(ev) => { ev.stopPropagation(); openEditModal(goal); }}
                              className="flex-1 h-12 text-[10px] font-black uppercase tracking-widest bg-zinc-800 hover:bg-zinc-700 text-white shadow-lg rounded-[20px] transition-all border border-white/10"
                            >
                              <Edit2 className="w-4 h-4 mr-2 text-zinc-400" /> Editar
                          </Button>

                          {!goal.isShared && (
                            <Button
                              variant="destructive"
                              onClick={(ev) => { ev.stopPropagation(); handleDelete(goal); }}
                              className="h-12 w-12 p-0 shadow-lg rounded-[20px] bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-all border border-red-500/20"
                            >
                              <Trash2 className="w-5 h-5" />
                            </Button>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - WEALTH DASHBOARD */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] xl:w-[450px] shrink-0 sticky top-8 h-fit space-y-6">
        
        {/* Painel Mestre de Diagnóstico */}
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <PieChart size={16} className="text-primary"/> Gestão de Patrimônio
           </h3>

           {/* Card Mestre Adaptado */}
           <div className="p-5 border-b-4 border-b-emerald-500 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-[24px] relative overflow-hidden mb-6 border border-white/5">
             <div className="relative z-10">
               <div className="flex items-center gap-2 mb-1.5">
                 <TrendingUp className="w-4 h-4 text-emerald-500" strokeWidth={3} />
                 <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Acumulado Geral</span>
               </div>
               <p className="font-black text-4xl text-foreground tracking-tighter truncate">
                 {formatDisplayValue(stats.totalSaved)}
               </p>
             </div>
           </div>

           <div className="space-y-5">
              {/* Radar de Progresso Global */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Progresso Global</span>
                  <span className="text-xs font-black text-primary">{Math.floor(stats.globalProgress)}%</span>
                </div>
                <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-white/5 shadow-inner">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-1000"
                    style={{ width: `${Math.min(stats.globalProgress, 100)}%` }}
                  />
                </div>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-2 text-right">
                  Alvo Total: {formatDisplayValue(stats.totalTarget)}
                </p>
              </div>

              <div className="h-px bg-white/5 w-full" />

              {/* Estatísticas de Sucesso */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col justify-center items-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5">
                   <Trophy className="w-6 h-6 text-yellow-500 mb-2" />
                   <p className="text-[9px] font-black uppercase tracking-widest text-zinc-500 mb-1">Realizados</p>
                   <span className="text-2xl font-black text-white">{stats.completed}</span>
                </div>
                <div className="flex flex-col justify-center items-center p-4 rounded-2xl bg-primary/5 border border-primary/20">
                   <Rocket className="w-6 h-6 text-primary mb-2" />
                   <p className="text-[9px] font-black uppercase tracking-widest text-primary/70 mb-1">Em Andamento</p>
                   <span className="text-2xl font-black text-primary">{stats.active}</span>
                </div>
              </div>
           </div>
        </div>
      </div>

      {/* ============================================================================
          🚀 MODAL: CRIAR / EDITAR META ELITE
          ============================================================================ */}
      <Modal isOpen={isAddModalOpen} onClose={() => { playClick(); setIsAddModalOpen(false); }} title={editingGoalId ? "AJUSTAR SONHO" : "NOVO SONHO"}>
        <form onSubmit={handleCreateGoal} className="space-y-5 py-2">
          
          <div className={cn(
            'flex items-center justify-between p-4 rounded-[20px] border transition-all shadow-inner',
            isCoupleEnabled ? 'bg-amber-500/10 border-amber-500/30' : 'bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/5 opacity-60'
          )}>
            <div className="flex items-center gap-3">
              <div className={cn("p-2 rounded-xl", isCoupleEnabled ? "bg-amber-500/20 text-amber-500" : "bg-zinc-800 text-muted-foreground")}><Users className="w-5 h-5" /></div>
              <div>
                <Label className="text-xs font-black uppercase text-foreground">Meta Compartilhada?</Label>
                {!isCoupleEnabled ? (
                  <p className="text-[9px] text-red-500 font-bold flex items-center gap-1 mt-0.5"><AlertTriangle className="w-3 h-3" /> Ative o Casal nas configurações.</p>
                ) : (
                  <p className="text-[9px] text-amber-600/80 font-black uppercase tracking-widest mt-0.5">Sincroniza os depósitos</p>
                )}
              </div>
            </div>
            <Switch checked={formData.isShared} onCheckedChange={(checked) => { playClick(); setFormData((prev) => ({ ...prev, isShared: checked })); }} disabled={!isCoupleEnabled || !!editingGoalId} className="data-[state=checked]:bg-amber-500" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Nome do Sonho</Label>
            <Input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="EX: VIAGEM PARA JAPÃO" className="h-14 font-black uppercase bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-foreground rounded-[20px] focus:border-primary" autoFocus />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Alvo (R$)</Label>
              <div className="relative">
                <span className="absolute left-4 top-4 text-xs font-black text-muted-foreground uppercase">R$</span>
                <Input type="number" value={formData.targetAmount} onChange={(e) => setFormData({ ...formData, targetAmount: e.target.value })} placeholder="0.00" className="h-14 pl-10 font-black bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-emerald-500 text-lg rounded-[20px] focus:border-emerald-500" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Prazo (Data)</Label>
              <Input type="date" value={formData.goalDate} onChange={(e) => setFormData({ ...formData, goalDate: e.target.value })} className="h-14 font-black bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-foreground text-xs rounded-[20px] focus:border-primary" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Categoria</Label>
            <select value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value as SavingsCategory })} className="w-full h-14 rounded-[20px] px-4 text-xs font-black uppercase tracking-widest bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 text-foreground appearance-none focus:border-primary outline-none">
              {Object.entries(SAVINGS_CATEGORIES).map(([k, v]) => (<option key={k} value={k}>{String(v)}</option>))}
            </select>
          </div>

          <Button disabled={isSubmitting} type="submit" className={cn('w-full h-16 font-black uppercase tracking-[0.2em] text-black shadow-lg rounded-[24px] mt-4 transition-all active:scale-95 text-sm', formData.isShared ? 'bg-amber-500 hover:bg-amber-400 shadow-amber-500/20' : 'bg-primary hover:bg-primary/90 shadow-primary/20')}>
            {isSubmitting ? <Loader2 className="animate-spin w-5 h-5 mx-auto" /> : editingGoalId ? 'Confirmar Alterações' : formData.isShared ? 'Salvar Meta do Casal' : 'Salvar Meta Pessoal'}
          </Button>
        </form>
      </Modal>

      {/* ============================================================================
          🚀 MODAL: DEPOSITAR (GUARDAR DINHEIRO)
          ============================================================================ */}
      <Modal isOpen={isDepositModalOpen} onClose={closeDepositModal} title="GUARDAR DINHEIRO">
        <form onSubmit={handleDeposit} className="space-y-6 py-4">
          <div className="text-center p-5 bg-black/5 dark:bg-black/20 rounded-[28px] border border-black/10 dark:border-white/10 shadow-inner">
             <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-1">Destino</p>
             <p className="text-xl font-black uppercase text-foreground tracking-tighter truncate px-2">{selectedGoal?.name}</p>
          </div>

          {selectedGoal?.isShared && (
            <div className="space-y-2">
              <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1">Origem do Depósito</Label>
              <div className="grid grid-cols-2 gap-3">
                <Button type="button" variant={depositWho === 'owner' ? 'default' : 'outline'} onClick={() => { playClick(); setDepositWho('owner'); }} className={cn('h-14 rounded-[20px] uppercase font-black tracking-widest border-black/10 dark:border-white/10', depositWho === 'owner' ? 'bg-primary text-black border-transparent' : 'bg-transparent text-primary hover:bg-primary/10')}>
                  Fui Eu
                </Button>
                <Button type="button" variant={depositWho === 'guest' ? 'default' : 'outline'} onClick={() => { playClick(); setDepositWho('guest'); }} disabled={!groupData?.guest} className={cn('h-14 rounded-[20px] uppercase font-black tracking-widest border-black/10 dark:border-white/10', depositWho === 'guest' ? 'bg-amber-500 text-black border-transparent' : 'bg-transparent text-amber-500 hover:bg-amber-500/10')}>
                  Parceiro
                </Button>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase font-black text-muted-foreground tracking-widest ml-1 text-center block">Valor a Depositar</Label>
            <Input autoFocus type="number" inputMode="decimal" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="0,00" className="text-center text-4xl font-black h-20 bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-emerald-500 rounded-[28px] focus:border-emerald-500" />
          </div>

          <Button type="submit" className="w-full h-16 bg-emerald-500 text-black font-black uppercase tracking-[0.2em] hover:bg-emerald-400 shadow-[0_15px_30px_rgba(16,185,129,0.2)] rounded-[28px] mt-4 transition-all active:scale-95 text-sm">
            Confirmar e Guardar
          </Button>
        </form>
      </Modal>
    </div>
  );
}
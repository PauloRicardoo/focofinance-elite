// src/features/income/IncomePage.tsx
// ============================================================================
// MOTOR DE RENDAS ELITE V32.0 — DASHBOARD FINANCEIRO (PC & MOBILE)
// FOCO: PAINEL LATERAL DE ANÁLISE (RENDA FIXA VS VARIÁVEL) E TOP ORIGENS
// ============================================================================

import React, { useMemo, useState } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { formatCurrency, formatDateShort, generateId } from '@/core/utils/helpers';
import { PersonId, Income } from '@/core/types/finance';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { 
  Plus, Wallet, Trash2, Calendar, Edit2, TrendingUp, 
  CheckCircle2, RefreshCw, PieChart, ArrowUpRight, BarChart3 
} from 'lucide-react';
import { toast } from 'sonner';
import { playSound, playClick } from '@/lib/sounds'; 
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const INCOME_CATEGORIES: Record<string, string> = {
  salario: 'Salário Base',
  freelance: 'Freelance',
  investimentos: 'Rendimentos',
  bonus: 'Bônus / Comissão',
  presente: 'Presente / Doação',
  outros: 'Outras Entradas' 
};

export default function IncomePage() {
  const { incomes = [], settings, addIncome, deleteIncome, updateIncome, updateUser, checkAchievements } = useFinanceStore();
  const { activeGroupId, updateMyProfile } = useCoupleStore();

  const isCoupleEnabled = !!activeGroupId;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'salario',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    person: 'user1' as PersonId,
    isRecurring: false
  });

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'salario',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      person: 'user1',
      isRecurring: false
    });
    setEditingId(null);
  };

  const handleEdit = (income: Income) => {
    playClick(); 
    setFormData({
      name: income.name,
      description: income.description || '',
      category: income.category,
      amount: String(income.amount),
      date: (income.date || '').split('T')[0],
      person: income.person || 'user1',
      isRecurring: !!income.isRecurring
    });
    setEditingId(income.id);
    setIsModalOpen(true);
  };

  const handleDelete = (id: string) => {
    if (!confirm('Deseja excluir permanentemente esta entrada de renda?')) return;
    deleteIncome(id);
    toast.success('Renda removida do histórico.');
    playSound('delete' as any); 
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name || !formData.amount) {
      playSound('error' as any);
      return toast.error('O nome e o valor são obrigatórios');
    }

    const amount = Number(formData.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      playSound('error' as any);
      return toast.error('Insira um valor válido');
    }

    const isoDate = new Date(formData.date + 'T12:00:00').toISOString();

    const payload = {
      name: formData.name.toUpperCase(),
      description: formData.description,
      category: String(formData.category),
      amount,
      date: isoDate,
      person: formData.person,
      isRecurring: formData.isRecurring
    };

    if (formData.category === 'salario' && formData.person === 'user1') {
      const salaryDay = new Date(formData.date).getDate();
      updateUser({ salary: amount, salaryDay } as any);

      if (isCoupleEnabled) {
        try {
          await updateMyProfile({ salary: amount, income: amount });
        } catch (err) {
          toast.error('Não consegui sincronizar seu salário com o grupo (verifique conexão).');
        }
      }
    }

    if (editingId) {
      updateIncome(editingId, payload as any);
      toast.success('Renda atualizada com sucesso!');
    } else {
      addIncome({ id: generateId(), ...(payload as any) });
      toast.success('Nova entrada registrada!');
    }

    playSound('success'); 
    if (checkAchievements) checkAchievements(); 
    setIsModalOpen(false);
    resetForm();
  };

  const totalIncome = incomes.reduce((acc, i) => acc + (i.amount || 0), 0);
  const formatValue = (v: number) => (settings.privacyMode ? 'R$ ••••' : formatCurrency(v, settings.locale, settings.currency));

  // 🔥 INTELIGÊNCIA ANALÍTICA PARA O DASHBOARD PC
  const stats = useMemo(() => {
    let recurring = 0;
    let variable = 0;
    const byCategory: Record<string, number> = {};

    incomes.forEach(i => {
      const val = i.amount || 0;
      // Classifica como renda fixa se for recorrente ou salário base
      if (i.isRecurring || i.category === 'salario') recurring += val;
      else variable += val;

      byCategory[i.category] = (byCategory[i.category] || 0) + val;
    });

    // Top 3 Origens de Renda
    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat, val]) => ({ cat, val }));

    return { recurring, variable, topCategories };
  }, [incomes]);

  return (
    // 🔥 ESTRUTURA GLOBAL: Flexbox Híbrido (Desktop vs Mobile)
    <div className="min-h-screen bg-background pb-32 animate-in fade-in duration-500 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER ELITE */}
        <header className="pt-8 lg:pt-0 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-emerald-500/10 rounded-[20px] shadow-inner shrink-0">
              <Wallet className="w-6 h-6 lg:w-8 lg:h-8 text-emerald-500" strokeWidth={2.5} />
            </div>
            <div className="min-w-0 pr-4">
              <h1 className="text-2xl lg:text-3xl font-black flex items-center gap-2 text-foreground tracking-tighter uppercase italic truncate">
                Rendas
              </h1>
              <p className="text-[10px] lg:text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1 truncate">
                Fluxo de Caixa {isCoupleEnabled && <span className="text-pink-500 ml-1">• Sincronizado</span>}
              </p>
            </div>
          </div>

          <Button
            onClick={() => { playClick(); resetForm(); setIsModalOpen(true); }}
            size="icon"
            className="h-12 w-12 lg:h-14 lg:w-14 rounded-[20px] bg-emerald-500 hover:bg-emerald-400 text-black shadow-[0_10px_30px_rgba(16,185,129,0.3)] transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={3.5} />
          </Button>
        </header>

        {/* CARD MESTRE DE RENDAS TOTAIS (Mobile apenas - No PC vai pra lateral) */}
        <div className="block lg:hidden">
          <div className="glass-card p-7 border-b-4 border-b-emerald-500 bg-emerald-950/10 rounded-[36px] relative overflow-hidden shadow-xl">
            <div className="absolute top-0 right-0 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none animate-pulse" />
            <div className="relative z-10">
              <p className="text-[10px] font-black uppercase text-emerald-500 tracking-[0.2em] mb-1">Total Entradas (Mês)</p>
              <p className="text-4xl sm:text-5xl font-black text-foreground tracking-tighter leading-none truncate">{formatValue(totalIncome)}</p>
            </div>
          </div>
        </div>

        {/* HISTÓRICO DE ENTRADAS (2 Colunas no PC) */}
        <div className="space-y-4 pt-2">
          <h2 className="text-[11px] font-black text-muted-foreground uppercase tracking-[0.2em] px-2 hidden lg:block">Histórico Recente</h2>

          {incomes.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 opacity-50 space-y-4 animate-in zoom-in-95 col-span-full border border-dashed border-white/10 rounded-[32px] bg-black/5">
              <div className="w-20 h-20 bg-zinc-900 rounded-[28px] flex items-center justify-center shadow-inner border border-white/5">
                <TrendingUp className="w-10 h-10 text-muted-foreground" strokeWidth={2} />
              </div>
              <div className="text-center px-4">
                <p className="text-sm font-black text-muted-foreground uppercase tracking-widest">Aguardando Entradas</p>
                <p className="text-[10px] text-muted-foreground mt-2 font-bold uppercase italic">Adicione seu salário ou extras.</p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6">
            {incomes.map((income) => (
              <div
                key={income.id}
                className={cn(
                  "glass-card p-5 border-l-4 border-l-emerald-500 rounded-[24px] transition-all group shadow-sm bg-black/20 dark:bg-zinc-900/40 flex flex-col justify-between relative",
                  // Efeitos Premium no PC
                  "lg:hover:-translate-y-1 lg:hover:shadow-lg"
                )}
              >
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="p-3.5 rounded-[18px] bg-emerald-500/10 text-emerald-500 shadow-inner shrink-0">
                      {income.category === 'salario' ? <Wallet size={22} strokeWidth={2.5} /> : <TrendingUp size={22} strokeWidth={2.5} />}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-black text-sm text-foreground uppercase tracking-tight truncate max-w-[140px] sm:max-w-[180px]">{income.name}</h3>
                        {income.isRecurring && <RefreshCw size={12} className="text-emerald-500 animate-spin-slow shrink-0" />}
                      </div>

                      <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                        <span className="text-[8px] font-black text-muted-foreground uppercase bg-black/10 dark:bg-white/5 px-2 py-0.5 rounded-md border border-black/5 dark:border-white/10 whitespace-nowrap">
                          {INCOME_CATEGORIES[income.category] || income.category}
                        </span>
                        <span className="text-[9px] text-muted-foreground font-black uppercase flex items-center gap-1 whitespace-nowrap">
                          <Calendar className="w-3 h-3" /> {formatDateShort(income.date)}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 pl-2">
                    <p className="font-black text-emerald-500 text-lg sm:text-xl tracking-tighter truncate max-w-[100px]">+{formatValue(income.amount)}</p>
                  </div>
                </div>

                <div className="flex justify-end gap-3 mt-4 pt-3 border-t border-black/5 dark:border-white/5 mt-auto">
                  <button
                    onClick={() => handleEdit(income)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-black/5 dark:bg-white/5 rounded-xl text-[10px] uppercase font-black text-muted-foreground hover:text-emerald-500 transition-colors tracking-widest active:scale-95"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Ajustar
                  </button>
                  <button
                    onClick={() => handleDelete(income.id)}
                    className="flex items-center gap-1.5 px-3 py-2 bg-red-500/10 rounded-xl text-[10px] uppercase font-black text-red-500 hover:bg-red-500 hover:text-white transition-colors tracking-widest active:scale-95"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remover
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - DASHBOARD ANALÍTICO */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] xl:w-[450px] shrink-0 sticky top-8 h-fit space-y-6">
        
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <PieChart size={16} className="text-emerald-500"/> Análise de Receita
           </h3>

           {/* Card Mestre Adaptado para a Lateral */}
           <div className="p-5 border-b-4 border-b-emerald-500 bg-gradient-to-br from-emerald-500/10 to-transparent rounded-[24px] relative overflow-hidden mb-6 border border-white/5">
             <div className="relative z-10">
               <div className="flex items-center gap-2 mb-1.5">
                 <Wallet className="w-4 h-4 text-emerald-500" strokeWidth={3} />
                 <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Total Arrecadado</span>
               </div>
               <p className="font-black text-4xl text-foreground tracking-tighter truncate">
                 {formatValue(totalIncome)}
               </p>
             </div>
           </div>

           <div className="space-y-5">
              {/* Cards de Renda Fixa vs Variável */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col justify-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5 relative overflow-hidden">
                   <div className="absolute right-0 top-0 p-3 opacity-10"><RefreshCw size={40} /></div>
                   <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500/70 mb-1">Renda Fixa</p>
                   <span className="text-xl font-black text-emerald-500 truncate z-10">{formatValue(stats.recurring)}</span>
                   <p className="text-[8px] font-bold text-zinc-500 mt-1 uppercase tracking-widest">Base Segura</p>
                </div>
                <div className="flex flex-col justify-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5 relative overflow-hidden">
                   <div className="absolute right-0 top-0 p-3 opacity-10"><ArrowUpRight size={40} /></div>
                   <p className="text-[9px] font-black uppercase tracking-widest text-blue-500/70 mb-1">Renda Variável</p>
                   <span className="text-xl font-black text-blue-500 truncate z-10">{formatValue(stats.variable)}</span>
                   <p className="text-[8px] font-bold text-zinc-500 mt-1 uppercase tracking-widest">Extras / Bônus</p>
                </div>
              </div>

              <div className="h-px bg-white/5 w-full" />

              {/* Top Origens */}
              <div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <BarChart3 size={12} /> Top 3 Origens
                </h4>
                <div className="space-y-3">
                  {stats.topCategories.length === 0 ? (
                    <p className="text-xs text-zinc-600 font-medium">Sem dados suficientes.</p>
                  ) : (
                    stats.topCategories.map((item, idx) => {
                      const percentage = totalIncome > 0 ? (item.val / totalIncome) * 100 : 0;
                      return (
                        <div key={item.cat} className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-zinc-300">{idx + 1}. {INCOME_CATEGORIES[item.cat] || item.cat}</span>
                            <span className="text-emerald-500">{formatValue(item.val)}</span>
                          </div>
                          <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden">
                            <div className="h-full bg-emerald-500/50 rounded-full" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>
           </div>
        </div>
      </div>

      {/* ============================================================================
          🚀 MODAL DE INSERÇÃO / EDIÇÃO 
          ============================================================================ */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { playClick(); setIsModalOpen(false); resetForm(); }}
        title={editingId ? 'AJUSTAR RENDA' : 'NOVA ENTRADA'}
      >
        <form onSubmit={handleSubmit} className="space-y-6 py-2">
          
          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Origem da Renda</Label>
            <Input
              className="bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-foreground h-14 rounded-[20px] font-black uppercase focus:border-emerald-500 text-sm"
              placeholder="Ex: SALÁRIO MENSAL"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Valor</Label>
              <div className="relative">
                <span className="absolute left-4 top-4 text-xs font-black text-muted-foreground uppercase">R$</span>
                <Input
                  type="number"
                  placeholder="0,00"
                  className="bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-emerald-500 font-black h-14 pl-10 rounded-[20px] focus:border-emerald-500 text-lg sm:text-xl"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Data</Label>
              <Input
                type="date"
                className="bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 text-foreground h-14 rounded-[20px] font-black focus:border-emerald-500 text-sm"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1 tracking-widest">Categoria Base</Label>
            <div className="relative">
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full h-14 rounded-[20px] border border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/40 px-4 font-black uppercase text-xs text-foreground appearance-none focus:border-emerald-500 outline-none tracking-widest"
              >
                {Object.entries(INCOME_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>{v.toUpperCase()}</option>
                ))}
              </select>
              <div className="absolute right-5 top-1/2 -translate-y-1/2 pointer-events-none text-emerald-500">
                <TrendingUp size={18} strokeWidth={2.5} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-5 bg-black/5 dark:bg-black/20 border border-black/10 dark:border-white/10 rounded-[24px]">
            <div className="space-y-1 pr-4">
              <Label className="text-[11px] font-black text-foreground uppercase tracking-tighter">Entrada Recorrente?</Label>
              <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest leading-relaxed">Lança automaticamente no mês seguinte</p>
            </div>
            <Switch
              checked={formData.isRecurring}
              onCheckedChange={(checked) => { playClick(); setFormData({ ...formData, isRecurring: checked }); }}
              className="data-[state=checked]:bg-emerald-500"
            />
          </div>

          <Button
            type="submit"
            className="w-full h-16 bg-emerald-500 hover:bg-emerald-400 text-black font-black uppercase tracking-[0.2em] text-sm rounded-[24px] shadow-[0_15px_30px_rgba(16,185,129,0.2)] mt-4 transition-all active:scale-95"
          >
            <CheckCircle2 className="w-5 h-5 mr-3" strokeWidth={3} /> {editingId ? 'Confirmar Ajuste' : 'Registrar Renda'}
          </Button>
        </form>
      </Modal>
    </div>
  );
}
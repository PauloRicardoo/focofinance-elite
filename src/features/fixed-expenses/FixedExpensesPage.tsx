// src/features/fixed-expenses/FixedExpensesPage.tsx
// ============================================================================
// FIXOS ELITE V31.0 — DASHBOARD MULTI-COLUNAS (PC & MOBILE)
// FOCO: MÁQUINA DE RECORRÊNCIA COM PAINEL LATERAL ANALÍTICO NO DESKTOP
// ============================================================================

import { useState, useMemo } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { formatCurrency, generateId } from '@/core/utils/helpers';
import { DivisionType, PersonId, FixedExpense } from '@/core/types/finance';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {  
  Home, Zap, Droplet, Wifi, Flame, Phone, ShoppingCart, 
  Building2, Tv, MoreHorizontal, Plus, Pencil, Trash2, Users, ChevronDown, CheckCircle2,
  Activity, PieChart
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { playSound, playClick } from '@/lib/sounds'; 
import { motion } from 'framer-motion';

// --- DEFINIÇÕES LOCAIS ---
const FIXED_EXPENSE_CATEGORIES = {
  moradia: 'Moradia / Aluguel',
  luz: 'Energia Elétrica',
  agua: 'Água / Esgoto',
  gas: 'Gás',
  internet: 'Internet',
  celular: 'Celular / Telefone',
  mercado: 'Mercado Mensal',
  condominio: 'Condomínio',
  streaming: 'Streaming / Assinatura',
  outros: 'Outros'
} as const;

interface FixedExpenseV5 extends Omit<FixedExpense, 'payments'> {
  payments?: { id: string; month: string; paidAt: string; paidBy: PersonId }[];
  category: string;
}

type FixedExpenseCategory = keyof typeof FIXED_EXPENSE_CATEGORIES | string;

const CATEGORY_ICONS: Record<string, React.ElementType> = {
  aluguel: Home, moradia: Home, luz: Zap, energia: Zap, agua: Droplet, gas: Flame,
  internet: Wifi, telefone: Phone, celular: Phone, mercado: ShoppingCart,
  condominio: Building2, streaming: Tv, assinatura: Tv, outros: MoreHorizontal,
};

export default function FixedExpensesPage() {
  const { fixedExpenses, coupleMode, settings, addFixedExpense, updateFixedExpense, deleteFixedExpense, addXP } = useFinanceStore();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });

  const [formData, setFormData] = useState({
    name: '', category: 'outros' as FixedExpenseCategory, amount: '', dueDay: '10',
    isActive: true, isShared: false, divisionType: 'proportional' as DivisionType, fixedPercentage: '50',
  });

  const resetForm = () => {
    setFormData({ name: '', category: 'outros', amount: '', dueDay: '10', isActive: true, isShared: false, divisionType: 'proportional', fixedPercentage: '50' });
    setEditingId(null);
  };

  const handleEdit = (expense: any) => {
    playClick(); 
    setFormData({
      name: expense.name || '', 
      category: expense.category || 'outros', 
      amount: expense.amount?.toString() || '',
      dueDay: expense.dueDay?.toString() || '10', 
      isActive: expense.isActive ?? true, 
      isShared: expense.isShared || false,
      divisionType: expense.divisionType || 'proportional', 
      fixedPercentage: (expense.fixedPercentage || 50).toString(),
    });
    setEditingId(expense.id);
    setIsAddOpen(true);
  };

  const handleSave = () => {
    if (!formData.name || !formData.amount) {
      playSound('error' as any); 
      toast.error('Preencha os campos obrigatórios');
      return;
    }
    
    const expenseData: any = {
      name: formData.name.toUpperCase(),
      description: formData.name,
      category: formData.category,
      amount: parseFloat(formData.amount),
      dueDay: parseInt(formData.dueDay),
      isActive: formData.isActive,
      isShared: formData.isShared,
      divisionType: formData.isShared ? formData.divisionType : undefined,
      fixedPercentage: formData.divisionType === 'fixed' ? parseFloat(formData.fixedPercentage) : undefined,
    };

    if (editingId) {
      updateFixedExpense(editingId, expenseData);
      toast.success('Conta atualizada com sucesso!');
    } else {
      addFixedExpense({ 
        ...expenseData, 
        id: generateId(), 
        payments: [], 
        createdAt: new Date().toISOString() 
      } as any); 
      toast.success('Nova conta fixada no radar!');
    }
    setIsAddOpen(false);
    resetForm();
    playSound('success'); 
  };

  const handleDelete = (id: string) => {
    if (!confirm('Deseja excluir permanentemente esta conta fixa?')) return;
    deleteFixedExpense(id);
    playSound('delete' as any); 
    toast.success('Conta removida.');
  };

  const handleMarkPaid = (expense: any, paidBy: PersonId) => {
    const payments = expense.payments || [];
    const updatedPayments = [...payments, { 
      id: generateId(), 
      month: selectedMonth, 
      paidAt: new Date().toISOString(), 
      paidBy 
    }];
    updateFixedExpense(expense.id, { payments: updatedPayments } as any);
    
    addXP(10); 
    
    toast.success(`Conta Paga! +10 XP`);
    playSound('success'); 
  };

  const monthOptions = useMemo(() => {
    const options = [];
    const now = new Date();
    for (let i = -2; i <= 4; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
      options.push({ 
        value: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
        label: date.toLocaleDateString('pt-BR', { month: 'long', year: '2-digit' }).toUpperCase()
      });
    }
    return options;
  }, []);

  const formatValue = (val: number) => settings.privacyMode ? 'R$ ••••' : formatCurrency(val, settings.locale, settings.currency);
  
  const monthlyTotal = useMemo(() => (fixedExpenses || []).filter(e => e.isActive).reduce((acc, e) => acc + e.amount, 0), [fixedExpenses]);

  // Inteligência de Custo do Dashboard
  const stats = useMemo(() => {
    let paidAmount = 0;
    let pendingAmount = 0;
    let paidCount = 0;
    let totalCount = 0;

    (fixedExpenses || []).filter(e => e.isActive).forEach(raw => {
      const e = raw as unknown as FixedExpenseV5;
      totalCount++;
      const isPaid = (e.payments || []).some(p => p.month === selectedMonth);
      if (isPaid) {
        paidAmount += e.amount;
        paidCount++;
      } else {
        pendingAmount += e.amount;
      }
    });

    const completionRate = totalCount > 0 ? (paidCount / totalCount) * 100 : 0;

    return { paidAmount, pendingAmount, paidCount, totalCount, completionRate };
  }, [fixedExpenses, selectedMonth]);

  // ============================================================================
  // 🖼️ RENDERIZAÇÃO DA INTERFACE (CONTRASTE ELITE V3)
  // ============================================================================
  return (
    <div className="min-h-screen bg-background pb-32 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8 animate-in fade-in duration-500">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER ELITE */}
        <header className="pt-6 lg:pt-0 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-primary/10 rounded-[20px] shadow-inner shrink-0">
              <Home className="w-6 h-6 lg:w-8 lg:h-8 text-primary" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-black text-foreground uppercase tracking-tighter flex items-center gap-2 italic">
                Contas Fixas
              </h1>
              <p className="text-[10px] lg:text-xs text-muted-foreground font-black uppercase tracking-widest mt-1">
                Total Previsto: <span className="text-primary">{formatValue(monthlyTotal)}</span>
              </p>
            </div>
          </div>
          
          <Button 
            onClick={() => { playClick(); resetForm(); setIsAddOpen(true); }} 
            size="icon" 
            className="rounded-[20px] h-12 w-12 lg:h-14 lg:w-14 bg-primary text-black hover:bg-primary/90 shadow-[0_10px_30px_rgba(var(--primary),0.3)] transition-all active:scale-95 shrink-0"
          >
            <Plus className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={3.5} />
          </Button>
        </header>

        {/* SELETOR DE MÊS (FILTRO) */}
        <div className="relative">
          <select 
            value={selectedMonth} 
            onChange={(e) => { playClick(); setSelectedMonth(e.target.value); }} 
            className="w-full h-14 rounded-[24px] bg-black/5 dark:bg-zinc-900 border border-black/10 dark:border-white/10 px-5 text-[11px] font-black uppercase tracking-widest text-foreground appearance-none cursor-pointer focus:border-primary outline-none shadow-inner transition-colors"
          >
            {monthOptions.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
          </select>
          <ChevronDown className="absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 text-primary pointer-events-none" />
        </div>

        {/* LISTA DE CONTAS */}
        {/* 🔥 MUDANÇA: Grid de 2 colunas para telas médias/grandes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 pt-2">
          {fixedExpenses.length === 0 ? (
            <div className="glass-card p-16 text-center border-dashed border-black/10 dark:border-white/5 opacity-50 flex flex-col items-center col-span-full">
              <Home className="mx-auto mb-3 w-10 h-10 text-muted-foreground" strokeWidth={1.5} />
              <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Radar Limpo</p>
              <p className="text-[9px] text-muted-foreground font-bold italic mt-1">Adicione aluguel, internet, etc.</p>
            </div>
          ) : (
            fixedExpenses.map((rawExpense) => {
              const expense = rawExpense as unknown as FixedExpenseV5;
              
              const Icon = CATEGORY_ICONS[expense.category] || MoreHorizontal;
              const isPaid = (expense.payments || []).some((p) => p.month === selectedMonth);
              const isExpanded = expandedId === expense.id;

              return (
                <div 
                  key={expense.id} 
                  className={cn(
                    "glass-card overflow-hidden transition-all duration-300 border-l-4 rounded-[28px] shadow-sm flex flex-col justify-between relative", 
                    "lg:hover:-translate-y-1 lg:hover:shadow-xl cursor-default", // Hover Desktop
                    isPaid ? "border-emerald-500 bg-emerald-500/5 hover:bg-emerald-500/10" : "border-primary bg-background hover:shadow-md",
                    !expense.isActive && "opacity-50 grayscale border-zinc-500"
                  )}
                >
                  <div 
                    className="p-5 cursor-pointer active:scale-[0.99] transition-transform h-full flex flex-col justify-between" 
                    onClick={() => { playClick(); setExpandedId(isExpanded ? null : expense.id); }}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className={cn(
                          "p-3.5 rounded-2xl shadow-inner shrink-0", 
                          isPaid ? "bg-emerald-500/20 text-emerald-500" : !expense.isActive ? "bg-zinc-800 text-zinc-500" : "bg-primary/10 text-primary"
                        )}>
                          <Icon className="h-6 w-6" strokeWidth={2.5} />
                        </div>
                        <div className="min-w-0">
                          <h3 className={cn("font-black text-sm uppercase tracking-tight truncate", isPaid ? "text-emerald-500" : "text-foreground")}>{expense.name}</h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                             <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-black/10 dark:border-zinc-700 text-muted-foreground uppercase font-black">Dia {expense.dueDay}</Badge>
                             {!expense.isActive && <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-zinc-700 text-zinc-500 uppercase font-black">Pausada</Badge>}
                          </div>
                        </div>
                      </div>
                      <div className="text-right shrink-0 pl-2">
                        <p className={cn("font-black text-lg tracking-tighter leading-none mb-1.5", isPaid ? "text-emerald-500" : "text-foreground")}>{formatValue(expense.amount)}</p>
                        {isPaid && <Badge className="bg-emerald-500 text-black text-[9px] font-black uppercase tracking-widest">PAGO</Badge>}
                      </div>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 pt-4 border-t border-black/5 dark:border-white/5 bg-black/5 dark:bg-white/5 animate-in slide-in-from-top-2 flex gap-3">
                      {!isPaid && expense.isActive && (
                        <Button 
                          className="flex-1 bg-emerald-500 hover:bg-emerald-400 text-black font-black text-[10px] uppercase tracking-widest h-12 rounded-[20px] shadow-lg transition-all active:scale-95" 
                          onClick={(e) => { e.stopPropagation(); handleMarkPaid(expense, 'user1'); }}
                        >
                          <CheckCircle2 size={16} className="mr-1.5" /> MARCAR PAGO
                        </Button>
                      )}
                      <Button 
                        variant="outline" 
                        onClick={(e) => { e.stopPropagation(); handleEdit(expense); }} 
                        className={cn("h-12 rounded-[20px] bg-background border-black/10 dark:border-white/10 text-foreground shadow-sm transition-colors hover:bg-white/5", (isPaid || !expense.isActive) ? "flex-1" : "w-12")}
                      >
                        <Pencil className="w-4 h-4" /> {(isPaid || !expense.isActive) && <span className="ml-2 text-[10px] font-black uppercase">Editar</span>}
                      </Button>
                      <Button 
                        variant="ghost" 
                        onClick={(e) => { e.stopPropagation(); handleDelete(expense.id); }} 
                        className="h-12 w-12 rounded-[20px] bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white transition-colors shrink-0"
                      >
                        <Trash2 className="w-5 h-5" />
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - DASHBOARD FIXO */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] xl:w-[450px] shrink-0 sticky top-8 h-fit space-y-6">
        
        {/* Painel Mestre de Diagnóstico */}
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <Activity size={16} className="text-primary"/> Raio-X do Mês Selecionado
           </h3>

           {/* Card Mestre Adaptado */}
           <div className="p-5 border-b-4 border-b-primary bg-gradient-to-br from-primary/10 to-transparent rounded-[24px] relative overflow-hidden mb-6 border border-white/5">
             <PieChart className="absolute -bottom-6 -right-6 w-32 h-32 text-primary opacity-10 rotate-12" />
             <div className="relative z-10">
               <div className="flex items-center gap-2 mb-1.5">
                 <Home className="w-4 h-4 text-primary" strokeWidth={3} />
                 <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Custo de Vida Base</span>
               </div>
               <p className="font-black text-4xl text-foreground tracking-tighter truncate">
                 {formatValue(monthlyTotal)}
               </p>
             </div>
           </div>

           <div className="space-y-5">
              {/* Barra de Progresso do Mês */}
              <div>
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-black text-zinc-400 uppercase tracking-widest">Taxa de Pagamento</span>
                  <span className="text-xs font-black text-emerald-500">{Math.floor(stats.completionRate)}%</span>
                </div>
                <div className="w-full h-3 bg-zinc-950 rounded-full overflow-hidden border border-white/5 shadow-inner">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(stats.completionRate, 100)}%` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-primary to-emerald-500"
                  />
                </div>
                <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-2 text-right">
                  {stats.paidCount} de {stats.totalCount} Contas Pagas
                </p>
              </div>

              <div className="h-px bg-white/5 w-full" />

              {/* Estatísticas de Sucesso */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col justify-center items-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5">
                   <p className="text-[9px] font-black uppercase tracking-widest text-emerald-500/70 mb-1">Total Pago</p>
                   <span className="text-xl font-black text-emerald-500 truncate w-full text-center">{formatValue(stats.paidAmount)}</span>
                </div>
                <div className="flex flex-col justify-center items-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5">
                   <p className="text-[9px] font-black uppercase tracking-widest text-primary/70 mb-1">Pendente</p>
                   <span className="text-xl font-black text-primary truncate w-full text-center">{formatValue(stats.pendingAmount)}</span>
                </div>
              </div>
           </div>
        </div>
      </div>

      {/* ============================================================================
          🚀 MODAL: NOVA/EDITAR CONTA ELITE
          ============================================================================ */}
      <Modal isOpen={isAddOpen} onClose={() => { playClick(); setIsAddOpen(false); resetForm(); }} title={editingId ? 'AJUSTAR CONTA' : 'NOVA CONTA FIXA'}>
        <div className="space-y-5 pb-4 pt-2">
          
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Nome do Serviço</Label>
            <Input 
              value={formData.name} 
              onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))} 
              placeholder="Ex: ALUGUEL / NETFLIX" 
              className="h-14 font-black uppercase text-foreground bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-[20px] focus:border-primary" 
              autoFocus
            />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Valor Fixo</Label>
              <div className="relative">
                 <span className="absolute left-4 top-4 text-xs font-black text-muted-foreground uppercase">R$</span>
                 <Input type="number" value={formData.amount} onChange={(e) => setFormData(p => ({ ...p, amount: e.target.value }))} className="h-14 pl-10 font-black text-emerald-500 text-lg bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-[20px] focus:border-emerald-500" placeholder="0.00" />
              </div>
            </div>
            
            <div className="space-y-1.5">
              <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Dia do Vencimento</Label>
              <Input type="number" value={formData.dueDay} onChange={(e) => setFormData(p => ({ ...p, dueDay: e.target.value }))} className="h-14 font-black text-center text-lg bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-[20px] text-foreground focus:border-primary" />
            </div>
          </div>
          
          <div className="space-y-1.5">
            <Label className="text-[10px] font-black uppercase text-muted-foreground tracking-widest ml-1">Categoria (Ícone)</Label>
            <div className="relative">
              <select 
                value={formData.category} 
                onChange={(e) => setFormData(p => ({ ...p, category: e.target.value as FixedExpenseCategory }))} 
                className="w-full h-14 bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-[20px] px-5 text-xs font-black uppercase tracking-widest text-foreground appearance-none focus:border-primary outline-none shadow-inner"
              >
                {Object.entries(FIXED_EXPENSE_CATEGORIES).map(([k, v]) => (
                  <option key={k} value={k}>{String(v).toUpperCase()}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-primary pointer-events-none" />
            </div>
          </div>
          
          {coupleMode?.enabled && (
            <div className="flex flex-col gap-3 p-5 bg-pink-500/5 border border-pink-500/20 rounded-[24px]">
               <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                   <div className="p-2 bg-pink-500/20 rounded-xl">
                     <Users className="w-4 h-4 text-pink-500" />
                   </div>
                   <div>
                     <Label className="text-xs font-black uppercase text-foreground">Dividir com Parceiro</Label>
                     <p className="text-[9px] text-pink-500 font-bold uppercase tracking-widest mt-0.5">Sincroniza no Modo Casal</p>
                   </div>
                 </div>
                 <Switch 
                   checked={formData.isShared} 
                   onCheckedChange={(c) => { playClick(); setFormData(p => ({ ...p, isShared: c })); }} 
                   className="data-[state=checked]:bg-pink-500" 
                 />
               </div>
               
               {formData.isShared && (
                 <div className="pt-3 border-t border-pink-500/10 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
                   <Label className="text-[10px] font-black uppercase text-pink-500/70 tracking-widest">Tipo de Divisão</Label>
                   <div className="relative">
                      <select
                        value={formData.divisionType}
                        onChange={(e) => setFormData(p => ({ ...p, divisionType: e.target.value as DivisionType }))}
                        className="h-10 bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-xl px-3 text-[10px] font-black uppercase tracking-widest text-foreground appearance-none focus:border-pink-500 outline-none pr-8"
                      >
                        <option value="proportional">Proporcional (Renda)</option>
                        <option value="50_50">50/50 (Metade)</option>
                      </select>
                      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-pink-500 pointer-events-none" />
                   </div>
                 </div>
               )}
            </div>
          )}

          <div className="flex items-center justify-between p-5 bg-black/5 dark:bg-black/20 border border-black/10 dark:border-white/10 rounded-[24px]">
             <div>
               <Label className="text-xs font-black uppercase text-foreground">Conta Ativa Mensalmente</Label>
               <p className="text-[9px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">Sempre gera no mês seguinte</p>
             </div>
             <Switch checked={formData.isActive} onCheckedChange={(c) => { playClick(); setFormData(p => ({ ...p, isActive: c })); }} className="data-[state=checked]:bg-emerald-500" />
          </div>
          
          <Button onClick={handleSave} className="w-full h-16 bg-primary text-black font-black uppercase tracking-[0.2em] shadow-lg rounded-[24px] mt-4 transition-all active:scale-95 text-sm">
            SALVAR NO RADAR
          </Button>
        </div>
      </Modal>

    </div>
  );
}
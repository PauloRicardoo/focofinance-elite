// src/features/debts/DebtsPage.tsx
// ============================================================================
// GESTÃO DE DÍVIDAS ELITE V33.0 — DASHBOARD DE ENDIVIDAMENTO (PC & MOBILE)
// FOCO: CORREÇÃO DE IMPORTS E CÁLCULO DE PATRIMÔNIO UNIFICADO
// ============================================================================

import { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useTaskStore } from '@/features/tasks/store/useTaskStore'; 
import { formatCurrency, formatDateShort, generateId, getDaysUntil } from '@/core/utils/helpers';
import { DEBT_CATEGORIES, DebtCategory, DivisionType } from '@/core/types/finance';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { ReceiptScannerModal } from '@/features/finance/components/ReceiptScannerModal';
import { auth } from '@/core/services/firebase';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { playSound, playClick } from '@/lib/sounds'; 
import { NotificationEngine } from '@/core/notifications/NotificationEngine';
import {
  Plus, CreditCard, Check, Undo2, ChevronDown, ChevronUp, Trash2, Users,
  Car, Home, GraduationCap, ShoppingBag, Smartphone, Zap, HeartPulse,
  ShoppingCart, PartyPopper, MoreHorizontal, Building2, Landmark, Tag,
  Edit2, AlertTriangle, Wallet, ArrowRight, CheckCircle2,
  Camera, Sparkles, Activity, ShieldAlert, BarChart3, Calendar // ✅ CORREÇÃO: Calendar importado!
} from 'lucide-react';
import type { CoupleDebt } from '@/features/couple/types';

// ============================================================================
// 🛠️ MOTOR DE CATEGORIAS E NORMALIZAÇÃO
// ============================================================================

const getCategoryIcon = (category: string) => {
  const map: Record<string, any> = {
    carro: Car, transporte: Car, casa: Home, aluguel: Home, educacao: GraduationCap, estudos: GraduationCap,
    compras: ShoppingBag, mercado: ShoppingCart, eletronicos: Smartphone, tecnologia: Smartphone,
    lazer: PartyPopper, viagem: PartyPopper, saude: HeartPulse, farmacia: HeartPulse,
    contas: Zap, luz: Zap, agua: Zap, cartao: CreditCard, banco: Landmark, emprestimo: Building2, outros: MoreHorizontal
  };
  return map[category ? category.toLowerCase() : 'outros'] || Tag;
};

type NormalizedInstallment = {
  id: string; number: number; value: number; dueDate: string; status: 'paid' | 'pending' | 'late'; paidAmount?: number;
};

function normalizeInstallments(raw: any[]): NormalizedInstallment[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((inst: any, idx: number): NormalizedInstallment => {
    if (inst?.id && typeof inst.number === 'number' && typeof inst.value === 'number' && inst?.status) {
      return { 
        id: String(inst.id), number: Number(inst.number), value: Number(inst.value), 
        dueDate: String(inst.dueDate || new Date().toISOString()), 
        status: (inst.status === 'paid' || inst.status === 'late') ? inst.status : 'pending', 
        paidAmount: Number(inst.paidAmount || 0) 
      };
    }
    if (typeof inst?.index === 'number' && typeof inst?.amount === 'number') {
      const paid = Boolean(inst?.paid);
      return { 
        id: String(inst?.id || `couple_${idx}_${inst.index}`), number: Number(inst.index), 
        value: Number(inst.amount), dueDate: String(inst?.dueDate || new Date().toISOString()), 
        status: paid ? 'paid' : 'pending', paidAmount: paid ? Number(inst.amount) : 0 
      };
    }
    const value = Number(inst?.value ?? inst?.amount ?? 0);
    const paidAmount = Number(inst?.paidAmount ?? 0);
    const status = inst?.status === 'paid' || inst?.paid === true || paidAmount >= value - 0.01 ? 'paid' : 'pending';
    return { 
      id: String(inst?.id || `inst_${idx}`), number: Number(inst?.number ?? inst?.index ?? idx + 1), 
      value, dueDate: String(inst?.dueDate || new Date().toISOString()), status, paidAmount 
    };
  }).sort((a, b) => a.number - b.number);
}

export default function DebtsPage() {
  const location = useLocation();
  
  const { 
    debts, settings, customCategories, addDebt, updateDebt, deleteDebt, 
    payInstallment, unpayInstallment, addCustomCategory, addIncome, checkBalance, user,
    addXP 
  } = useFinanceStore();
  
  const { 
    activeGroupId, groupData, addDebt: addCoupleDebt, 
    updateDebt: updateCoupleDebt, payDebt: payCoupleDebt 
  } = useCoupleStore();
  
  const { addTask } = useTaskStore(); 
  
  const isCoupleEnabled = !!activeGroupId;
  const myUid = auth.currentUser?.uid || user?.id;

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false); 
  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [expandedDebtId, setExpandedDebtId] = useState<string | null>(null);

  const [personalPayConfirm, setPersonalPayConfirm] = useState<{ debtId: string, instId: string, value: number, name: string } | null>(null);
  const [personalUnpayConfirm, setPersonalUnpayConfirm] = useState<{ debtId: string, instId: string, name: string } | null>(null);
  
  const [couplePayModalOpen, setCouplePayModalOpen] = useState(false);
  const [couplePayData, setCouplePayData] = useState<any | null>(null);
  const [couplePayMode, setCouplePayMode] = useState<'share' | 'full'>('share');
  const [couplePayAmount, setCouplePayAmount] = useState('');
  const [couplePayNote, setCouplePayNote] = useState('');

  const [isResolutionModalOpen, setIsResolutionModalOpen] = useState(false);
  const [resolutionData, setResolutionData] = useState<{ debtId: string; instId: string; valueToPay: number; missingAmount: number; } | null>(null);
  const [resolutionStep, setResolutionStep] = useState<'select' | 'form'>('select');
  const [resolutionType, setResolutionType] = useState<'income' | 'debt'>('income');
  const [resolutionForm, setResolutionForm] = useState({ description: '', amount: '', installments: '1' });

  const debtRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const highlightId = params.get('highlight');
    if (highlightId && debtRefs.current[highlightId]) {
      setExpandedDebtId(highlightId);
      setTimeout(() => debtRefs.current[highlightId]?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 100);
    }
  }, [location, debts]);

  const [formData, setFormData] = useState({
    name: '', category: 'outros' as DebtCategory, customCategory: '', installmentValue: '', installmentsCount: '',
    startDate: new Date().toISOString().split('T')[0], isShared: false, divisionType: 'equal' as DivisionType
  });

  const handleScanComplete = (scannedData: { merchant?: string, total?: number }) => {
    playSound('success'); 
    if (scannedData.merchant) {
      setFormData(prev => ({ ...prev, name: scannedData.merchant?.toUpperCase() || prev.name }));
    }
    if (scannedData.total) {
      setFormData(prev => ({ ...prev, installmentValue: String(scannedData.total), installmentsCount: '1' }));
    }
    setIsScannerOpen(false);
    toast.success("Dados da nota importados com sucesso!");
  };

  useEffect(() => {
    if (!isCoupleEnabled && formData.isShared) {
      setFormData((prev) => ({ ...prev, isShared: false, divisionType: 'equal' }));
    }
  }, [isCoupleEnabled, formData.isShared]);

  const allCategories = useMemo(() => {
    const cats: Record<string, string> = { ...DEBT_CATEGORIES };
    (customCategories?.debts || []).forEach((cat) => { cats[cat] = cat; });
    return cats;
  }, [customCategories]);

  const openEditModal = (debt: any) => {
    playClick(); 
    setEditingDebtId(debt.id);
    setFormData({
      name: debt.name, category: debt.category, customCategory: '', installmentValue: String(debt.installmentValue ?? ''),
      installmentsCount: String(debt.installmentsCount ?? ''), startDate: (debt.startDate || new Date().toISOString().split('T')[0]).slice(0, 10),
      isShared: debt.isShared || false, divisionType: debt.divisionType || 'equal'
    });
    setIsEditModalOpen(true);
  };

  const handleSaveDebt = async () => {
    if (!formData.name || !formData.installmentValue || !formData.installmentsCount) {
      playSound('error' as any);
      return toast.error('Preencha os campos obrigatórios');
    }

    const hasPartner = Boolean(groupData?.guest?.uid);
    const safeIsShared = isCoupleEnabled && hasPartner ? formData.isShared : false;
    const count = Math.max(1, parseInt(formData.installmentsCount));
    const val = Math.max(0, parseFloat(formData.installmentValue));

    const installments = Array.from({ length: count }).map((_, idx) => {
      const date = new Date(formData.startDate);
      date.setMonth(date.getMonth() + idx);
      return { id: generateId(), number: idx + 1, value: val, dueDate: date.toISOString(), status: 'pending' as const, paidAmount: 0 };
    });

    const payload: any = {
      name: formData.name.trim(), category: formData.category === 'personalizada' ? (formData.customCategory || 'outros') : formData.category,
      totalValue: val * count, installmentsCount: count, installmentValue: val, startDate: formData.startDate, recurrence: 'mensal', autoPay: false,
      installments, isShared: safeIsShared, divisionType: safeIsShared ? formData.divisionType : 'equal', fixedPercentage: 50, updatedAt: new Date().toISOString()
    };

    if (formData.category === 'personalizada' && formData.customCategory) addCustomCategory('debts', formData.customCategory);

    let debtId = editingDebtId;
    if (editingDebtId) {
      updateDebt(editingDebtId, payload);
      playSound('success'); 
      toast.success('Dívida atualizada!');
    } else {
      payload.id = generateId(); 
      payload.createdAt = new Date().toISOString();
      addDebt(payload);
      debtId = payload.id;
      
      addXP(20);

      payload.installments.forEach((inst: any) => {
        NotificationEngine.scheduleDebtReminder(inst.id, payload.name, inst.dueDate);
      });

      addTask({
        title: `Pagar: ${payload.name}`,
        category: 'financeiro',
        priority: 'alta',
        date: payload.startDate.split('T')[0],
        assignedTo: safeIsShared ? (activeGroupId || undefined) : undefined
      });

      playSound('success'); 
      toast.success('Dívida criada, Missão e Alarmes agendados!');
    }

    if (safeIsShared && isCoupleEnabled && hasPartner && debtId) {
      try {
        const couplePayload: CoupleDebt = {
          id: debtId, name: payload.name, amount: payload.totalValue, isShared: true, status: 'pending', payments: [], paidAmount: 0,
          installments: installments.map((i) => ({ index: i.number, amount: i.value, dueDate: i.dueDate, paid: false })),
          createdAt: payload.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString(), category: payload.category, linkedPersonalDebtId: debtId
        };
        if (editingDebtId) await updateCoupleDebt(editingDebtId, { name: couplePayload.name, amount: couplePayload.amount, installments: couplePayload.installments, updatedAt: new Date().toISOString() } as any);
        else await addCoupleDebt(couplePayload);
        toast.info('Sincronizado com o casal! 💑');
      } catch (error) { toast.error('Salvo no pessoal, erro ao enviar pro casal.'); }
    }

    setIsAddModalOpen(false); setIsEditModalOpen(false); setEditingDebtId(null);
    setFormData({ name: '', category: 'outros', customCategory: '', installmentValue: '', installmentsCount: '', startDate: new Date().toISOString().split('T')[0], isShared: false, divisionType: 'equal' });
  };

  const handleAttemptPayment = (debtId: string, instId: string, currentStatus: string, valueToPay: number, debtName: string, isShared: boolean) => {
    playClick(); 
    if (isShared) {
      if (currentStatus === 'paid') {
        toast.info('Acesse a aba Casal para estornar dívidas conjuntas.');
        return;
      }
      const debtData = debts.find(d => d.id === debtId);
      if(!debtData) return;
      setCouplePayData(debtData);
      setCouplePayMode('share');
      setCouplePayAmount(String((valueToPay / 2).toFixed(2))); 
      setCouplePayNote('');
      setCouplePayModalOpen(true);
      return;
    }

    if (currentStatus === 'paid') {
      setPersonalUnpayConfirm({ debtId, instId, name: debtName });
      return;
    }

    const validation = checkBalance ? checkBalance(valueToPay) : { hasBalance: true, missing: 0 };
    if (!validation.hasBalance) {
      playSound('error' as any); 
      setResolutionData({ debtId, instId, valueToPay, missingAmount: validation.missing });
      setResolutionForm({ description: '', amount: String(validation.missing.toFixed(2)), installments: '1' });
      setResolutionStep('select');
      setIsResolutionModalOpen(true);
      return;
    }

    setPersonalPayConfirm({ debtId, instId, value: valueToPay, name: debtName });
  };

  const executePersonalPay = () => {
    if (!personalPayConfirm) return;
    payInstallment(personalPayConfirm.debtId, personalPayConfirm.instId, 'user1', personalPayConfirm.value);
    playSound('success'); 
    toast.success("Parcela Paga!");
    setPersonalPayConfirm(null);
  };

  const executePersonalUnpay = () => {
    if (!personalUnpayConfirm) return;
    unpayInstallment(personalUnpayConfirm.debtId, personalUnpayConfirm.instId);
    playSound('delete' as any); 
    toast.success("Pagamento Desfeito!");
    setPersonalUnpayConfirm(null);
  };

  const executeCouplePay = async () => {
    if (!couplePayData || !myUid) return;
    const amount = parseFloat(couplePayAmount || '0');
    if (amount <= 0) return toast.error('Valor inválido.');
    if (couplePayMode === 'share' && !couplePayNote.trim()) return toast.error('Escreva como pagou.');

    try {
      await payCoupleDebt(couplePayData.id, amount, { kind: couplePayMode, note: couplePayNote.trim() });
      playSound('success'); 
      toast.success(couplePayMode === 'share' ? "Cota enviada ao Casal! ✅" : "Dívida quitada no Casal! 🚀");
      setCouplePayModalOpen(false);
    } catch { 
      playSound('error' as any);
      toast.error('Erro ao processar pagamento de casal.'); 
    }
  };

  const handleConfirmResolution = () => {
    if (!resolutionData || !resolutionForm.description || !resolutionForm.amount) return toast.error('Preencha todos os campos.');
    const amount = parseFloat(resolutionForm.amount);
    const now = new Date();

    if (resolutionType === 'income') {
      addIncome({ id: generateId(), name: resolutionForm.description.toUpperCase(), amount: amount, category: 'freelance', date: now.toISOString(), person: 'user1', isRecurring: false } as any);
      toast.success('Renda Extra criada!');
    } else {
      addIncome({ id: generateId(), name: `EMPRÉSTIMO: ${resolutionForm.description}`.toUpperCase(), amount: amount, category: 'outros', date: now.toISOString(), person: 'user1', isRecurring: false } as any);
      const installmentsCount = parseInt(resolutionForm.installments) || 1;
      const installmentValue = amount / installmentsCount;
      const nextMonth = new Date(); nextMonth.setMonth(nextMonth.getMonth() + 1);

      const newInstallments = Array.from({ length: installmentsCount }).map((_, idx) => {
        const d = new Date(nextMonth); d.setMonth(d.getMonth() + idx);
        return { id: generateId(), number: idx + 1, value: installmentValue, dueDate: d.toISOString(), status: 'pending' as const, paidAmount: 0 };
      });

      addDebt({
        id: generateId(), name: `PGTO EMPRÉSTIMO: ${resolutionForm.description}`, category: 'emprestimo', totalValue: amount, installmentsCount: installmentsCount,
        installmentValue: installmentValue, startDate: nextMonth.toISOString(), recurrence: 'mensal', autoPay: false, installments: newInstallments as any,
        createdAt: now.toISOString(), updatedAt: now.toISOString()
      });
      toast.success(`Empréstimo em ${installmentsCount}x criado!`);
    }

    playSound('success'); 
    setTimeout(() => {
      payInstallment(resolutionData.debtId, resolutionData.instId, 'user1');
      setIsResolutionModalOpen(false); setResolutionData(null); setResolutionStep('select');
    }, 100);
  };

  const handleDeleteDebt = (debtId: string) => {
    if (confirm('Atenção: Deseja realmente excluir esta dívida do radar?')) {
      playSound('delete' as any); 
      deleteDebt(debtId);
    }
  };

  // ✅ CORREÇÃO: Cálculo original do radar pendente restaurado e isolado
  const totalPendente = useMemo(() => {
    return (debts || []).reduce((acc, d: any) => {
      const insts = normalizeInstallments(d.installments || []);
      const paid = insts.reduce((s, i) => s + (i.status === 'paid' ? i.value : 0), 0);
      const total = Number(d.totalValue ?? d.amount ?? 0);
      return acc + Math.max(0, total - paid);
    }, 0);
  }, [debts]);

  // 🔥 INTELIGÊNCIA ANALÍTICA PARA O DASHBOARD PC
  const stats = useMemo(() => {
    let lateAmount = 0;
    let next7DaysAmount = 0;
    let monthlyLoad = 0;
    const byCategory: Record<string, number> = {};

    (debts || []).forEach(d => {
      const insts = normalizeInstallments(d.installments || []);
      let debtMonthlyAdded = false;

      insts.forEach(i => {
        if (i.status !== 'paid') {
          byCategory[d.category] = (byCategory[d.category] || 0) + i.value;

          const days = getDaysUntil(i.dueDate);
          if (days < 0) lateAmount += i.value;
          if (days >= 0 && days <= 7) next7DaysAmount += i.value;

          // Pega apenas a primeira parcela pendente de cada dívida para calcular a "Carga Mensal"
          if (!debtMonthlyAdded) {
            monthlyLoad += i.value;
            debtMonthlyAdded = true;
          }
        }
      });
    });

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([cat, val]) => ({ cat, val }));

    return { lateAmount, next7DaysAmount, monthlyLoad, topCategories };
  }, [debts]);

  const formatDisplayValue = (val: number) => {
    if (settings.privacyMode) return 'R$ ••••';
    return formatCurrency(val, settings.locale, settings.currency);
  };

  return (
    // 🔥 ESTRUTURA GLOBAL: Flexbox Híbrido (Desktop vs Mobile)
    <div className="min-h-screen bg-background pb-32 animate-in fade-in duration-500 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER DE DÍVIDAS */}
        <div className="flex items-center justify-between px-2 pt-8 lg:pt-0">
          <div className="flex items-center gap-4">
            <div className="p-2.5 bg-primary/10 rounded-[20px] shadow-inner shrink-0">
              <CreditCard className="w-6 h-6 lg:w-8 lg:h-8 text-primary" strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-2xl lg:text-3xl font-black text-foreground tracking-tighter italic uppercase flex items-center gap-2">
                Dívidas
              </h1>
              <p className="text-[10px] lg:text-xs text-muted-foreground font-black uppercase tracking-widest mt-1">
                Radar Pendente: <span className="text-primary">{formatDisplayValue(totalPendente)}</span>
              </p>
            </div>
          </div>
          <Button 
            onClick={() => { playClick(); setEditingDebtId(null); setIsAddModalOpen(true); }} 
            size="icon" 
            className="rounded-[20px] h-12 w-12 lg:h-14 lg:w-14 bg-primary hover:bg-primary/90 text-black shadow-[0_10px_30px_rgba(var(--primary),0.3)] transition-all active:scale-95"
          >
            <Plus className="w-6 h-6 lg:w-7 lg:h-7" strokeWidth={3.5} />
          </Button>
        </div>

        {/* ESTADO VAZIO */}
        {(debts || []).length === 0 && (
          <div className="flex flex-col items-center justify-center py-24 opacity-60 space-y-5 animate-in zoom-in-95 col-span-full border border-dashed border-white/10 rounded-[32px] bg-black/5">
            <div className="w-24 h-24 bg-black/10 dark:bg-zinc-900 rounded-[32px] flex items-center justify-center border border-black/5 dark:border-white/5 shadow-inner">
              <CreditCard className="w-12 h-12 text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-sm font-black text-muted-foreground uppercase tracking-widest">Radar Vazio</p>
              <p className="text-[10px] text-muted-foreground mt-2 font-bold uppercase italic">Seu nome não está sujo!</p>
            </div>
          </div>
        )}

        {/* LISTA DE DÍVIDAS: GRID DE 2 COLUNAS NO PC */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:gap-6 pt-2">
          {(debts || []).map((debt: any) => {
            const Icon = getCategoryIcon(debt.category);
            const isExpanded = expandedDebtId === debt.id;
            const insts = normalizeInstallments(debt.installments || []);
            const paidAmount = insts.reduce((acc, cur) => acc + (cur.status === 'paid' ? cur.value : 0), 0);
            const totalAmount = Number(debt.totalValue ?? debt.amount ?? 0);
            const remaining = Math.max(0, totalAmount - paidAmount);
            const isFullyPaid = remaining <= 0.01;
            const paidCount = insts.filter((i) => i.status === 'paid').length;

            return (
              <div 
                key={debt.id} 
                ref={(el) => (debtRefs.current[debt.id] = el)} 
                className={cn(
                  'glass-card border rounded-[28px] overflow-hidden transition-all duration-300 flex flex-col justify-between', 
                  'lg:hover:-translate-y-1 lg:hover:shadow-lg',
                  isFullyPaid ? 'border-emerald-500/30 bg-emerald-500/5' : 'border-black/5 dark:border-white/5 bg-background shadow-sm'
                )}
              >
                <div 
                  className="p-5 cursor-pointer active:scale-[0.99] transition-transform h-full flex flex-col justify-between" 
                  onClick={() => { playClick(); setExpandedDebtId(isExpanded ? null : debt.id); }}
                >
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={cn(
                        'p-3.5 rounded-[20px] shadow-inner shrink-0', 
                        isFullyPaid ? 'bg-emerald-500/20 text-emerald-500' : 'bg-black/5 dark:bg-zinc-800 text-muted-foreground'
                      )}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0">
                        <h3 className={cn('font-black text-sm uppercase truncate tracking-tight', isFullyPaid ? 'text-emerald-500' : 'text-foreground')}>
                          {debt.name}
                        </h3>
                        <div className="flex items-center flex-wrap gap-2 mt-1">
                          <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-black/10 dark:border-zinc-700 text-muted-foreground uppercase font-black">{debt.category}</Badge>
                          {debt.isShared && <Badge variant="outline" className="text-[8px] h-4 px-1.5 border-purple-500/30 text-purple-400 uppercase font-black gap-1"><Users className="w-2.5 h-2.5" /> Casal</Badge>}
                        </div>
                      </div>
                    </div>
                    <div className="text-right shrink-0 pl-2">
                      <p className={cn('text-lg sm:text-xl font-black tracking-tighter leading-none', isFullyPaid ? 'text-emerald-500' : 'text-foreground')}>
                        {formatDisplayValue(remaining)}
                      </p>
                      <p className="text-[8px] text-muted-foreground font-black uppercase tracking-[0.2em] mt-1.5">Saldo Restante</p>
                    </div>
                  </div>
                  
                  <div className="flex items-center justify-between pt-3 border-t border-black/5 dark:border-white/5 mt-auto">
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest">{paidCount} / {Number(debt.installmentsCount ?? insts.length ?? 0)} Parcelas</p>
                    {isExpanded ? <ChevronUp className="w-5 h-5 text-primary" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                  </div>
                </div>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="bg-black/5 dark:bg-black/20 p-3 space-y-1.5 border-t border-black/5 dark:border-white/5"
                    >
                      {insts.map((inst) => {
                        const isPaid = inst.status === 'paid';
                        return (
                          <div key={inst.id} className={cn('flex items-center justify-between p-4 rounded-[20px] border transition-colors', isPaid ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-background border-black/5 dark:border-white/5')}>
                            <div className="flex items-center gap-4">
                              <div className={cn('w-10 h-10 rounded-2xl flex items-center justify-center text-[11px] font-black border', isPaid ? 'bg-emerald-500 text-black border-emerald-500' : 'bg-black/5 dark:bg-zinc-800 text-muted-foreground border-black/10 dark:border-zinc-700')}>
                                {inst.number}
                              </div>
                              <div>
                                <p className={cn('text-xs font-black uppercase tracking-widest', isPaid ? 'text-emerald-500' : 'text-muted-foreground')}>
                                  {formatDateShort(inst.dueDate)}
                                </p>
                                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5">{isPaid ? 'Pago' : 'Pendente'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className={cn('text-base font-black tabular-nums', isPaid ? 'text-emerald-500 line-through opacity-50' : 'text-foreground')}>
                                {formatDisplayValue(inst.value)}
                              </span>
                              <Button 
                                size="icon" 
                                variant="ghost" 
                                className={cn('h-10 w-10 rounded-[14px] transition-all', isPaid ? 'text-emerald-500 bg-emerald-500/10' : 'text-muted-foreground bg-black/5 dark:bg-white/5')} 
                                onClick={(e) => { e.stopPropagation(); handleAttemptPayment(debt.id, inst.id, inst.status, inst.value, debt.name, debt.isShared); }}
                              >
                                {isPaid ? <Undo2 className="w-5 h-5" /> : <Check className="w-5 h-5" strokeWidth={3} />}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                      <div className="flex gap-2 mt-4 pt-2">
                        <Button className="flex-1 h-12 text-[10px] font-black uppercase tracking-widest bg-black/5 dark:bg-zinc-800 text-foreground border border-black/10 dark:border-white/10 rounded-[20px] transition-all hover:bg-white/10" onClick={(e) => { e.stopPropagation(); openEditModal(debt); }}>
                          <Edit2 className="w-4 h-4 mr-2" /> Editar
                        </Button>
                        <Button variant="destructive" className="flex-1 h-12 text-[10px] font-black uppercase tracking-widest bg-red-500/10 text-red-500 border border-red-500/20 rounded-[20px] transition-all hover:bg-red-500 hover:text-white" onClick={(e) => { e.stopPropagation(); handleDeleteDebt(debt.id); }}>
                          <Trash2 className="w-4 h-4 mr-2" /> Excluir
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - RAIO-X DE DÍVIDAS */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] xl:w-[450px] shrink-0 sticky top-8 h-fit space-y-6">
        
        {/* Painel Mestre de Diagnóstico */}
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <Activity size={16} className="text-primary"/> Raio-X de Endividamento
           </h3>

           <div className="space-y-5">
              
              {/* Carga Mensal Estimada */}
              <div className="flex items-center justify-between p-5 bg-primary/10 border border-primary/20 rounded-[24px]">
                 <div>
                   <p className="text-[10px] font-black text-primary/70 uppercase tracking-widest mb-1">Carga Mensal Média</p>
                   <p className="text-2xl font-black text-primary tracking-tighter truncate">{formatDisplayValue(stats.monthlyLoad)}</p>
                 </div>
                 <div className="p-3 bg-primary/20 rounded-xl text-primary"><CreditCard size={24}/></div>
              </div>

              {/* Termômetro de Risco */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col justify-center p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                   <p className="text-[9px] font-black uppercase tracking-widest text-amber-500/70 mb-1 flex items-center gap-1"><Calendar size={12}/> Próx. 7 Dias</p>
                   <span className="text-lg font-black text-amber-500 truncate">{formatDisplayValue(stats.next7DaysAmount)}</span>
                </div>
                <div className="flex flex-col justify-center p-4 rounded-2xl bg-red-500/10 border border-red-500/20">
                   <p className="text-[9px] font-black uppercase tracking-widest text-red-500/70 mb-1 flex items-center gap-1"><ShieldAlert size={12}/> Em Atraso</p>
                   <span className="text-lg font-black text-red-500 truncate">{formatDisplayValue(stats.lateAmount)}</span>
                </div>
              </div>

              <div className="h-px bg-white/5 w-full" />

              {/* Vazamento por Categoria (Top 4) */}
              <div>
                <h4 className="text-[10px] font-black text-zinc-400 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <BarChart3 size={12} /> Concentração de Dívida
                </h4>
                <div className="space-y-3">
                  {stats.topCategories.length === 0 ? (
                    <p className="text-xs text-zinc-600 font-medium">Sem dados suficientes.</p>
                  ) : (
                    stats.topCategories.map((item, idx) => {
                      const percentage = totalPendente > 0 ? (item.val / totalPendente) * 100 : 0;
                      return (
                        <div key={item.cat} className="space-y-1">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-wider">
                            <span className="text-zinc-300">{idx + 1}. {DEBT_CATEGORIES[item.cat as DebtCategory] || item.cat}</span>
                            <span className="text-primary">{formatDisplayValue(item.val)}</span>
                          </div>
                          <div className="w-full h-1.5 bg-black/20 rounded-full overflow-hidden">
                            <div className="h-full bg-primary/60 rounded-full transition-all duration-1000" style={{ width: `${percentage}%` }} />
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              </div>

           </div>
        </div>

        {/* Botão Atalho de Scanner */}
        <button 
          onClick={() => { playSound('camera_shutter' as any); setIsScannerOpen(true); }}
          className="w-full p-5 rounded-[32px] bg-zinc-900/40 border border-dashed border-white/20 flex items-center justify-between group lg:hover:-translate-y-1 lg:hover:border-primary/50 transition-all shadow-sm"
        >
          <div className="flex items-center gap-4">
            <div className="p-3 bg-primary rounded-[18px] text-black shadow-lg"><Camera size={22} strokeWidth={3} /></div>
            <div className="text-left">
              <p className="text-sm font-black text-foreground uppercase tracking-tighter">Nota Fiscal Mágica</p>
              <p className="text-[10px] text-primary font-bold uppercase tracking-widest mt-0.5">Criar dívida com foto</p>
            </div>
          </div>
          <Sparkles size={20} className="text-primary group-hover:animate-pulse" />
        </button>
      </div>

      <Modal isOpen={isAddModalOpen || isEditModalOpen} onClose={() => { playClick(); setIsAddModalOpen(false); setIsEditModalOpen(false); }} title={editingDebtId ? 'Ajustar Dívida' : 'Nova Dívida'}>
        <div className="space-y-6 py-2">
          {!editingDebtId && (
            <button 
              onClick={() => { playSound('camera_shutter' as any); setIsScannerOpen(true); }}
              className="w-full p-5 rounded-[24px] bg-primary/10 border border-dashed border-primary/40 flex items-center justify-between group active:scale-95 transition-all shadow-sm lg:hidden"
            >
              <div className="flex items-center gap-4">
                <div className="p-3 bg-primary rounded-[18px] text-black shadow-lg"><Camera size={22} strokeWidth={3} /></div>
                <div className="text-left">
                  <p className="text-sm font-black text-foreground uppercase tracking-tighter">Escanear Nota Fiscal</p>
                  <p className="text-[10px] text-primary font-bold uppercase tracking-widest mt-0.5">Extração OCR</p>
                </div>
              </div>
              <Sparkles size={20} className="text-primary animate-pulse" />
            </button>
          )}

          <div className="space-y-5">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Descrição</Label>
              <Input placeholder="Ex: Mercado Mensal" className="bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 h-14 font-black uppercase tracking-tight text-foreground rounded-2xl focus:border-primary" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Valor Parcela</Label>
                <div className="relative">
                  <span className="absolute left-4 top-4 text-xs font-black text-muted-foreground uppercase">R$</span>
                  <Input type="number" className="bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 h-14 pl-10 font-black text-xl text-emerald-500 rounded-2xl focus:border-primary" value={formData.installmentValue} onChange={(e) => setFormData({ ...formData, installmentValue: e.target.value })} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Qtd. Parcelas</Label>
                <Input type="number" className="bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 h-14 font-black text-center text-xl text-foreground rounded-2xl focus:border-primary" value={formData.installmentsCount} onChange={(e) => setFormData({ ...formData, installmentsCount: e.target.value })} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
               <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Categoria</Label>
                  <select className="w-full h-14 bg-black/5 dark:bg-zinc-950 border border-black/10 dark:border-white/10 rounded-2xl px-4 text-xs font-black text-foreground uppercase tracking-widest focus:border-primary appearance-none" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value as DebtCategory })}>
                    {Object.entries(allCategories).map(([key, label]) => (<option key={key} value={key}>{String(label).toUpperCase()}</option>))}
                  </select>
               </div>
               <div className="space-y-1.5">
                  <Label className="text-[10px] uppercase font-black tracking-widest text-muted-foreground ml-1">Data Início</Label>
                  <Input type="date" className="bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 h-14 text-xs font-black text-foreground rounded-2xl focus:border-primary" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} />
               </div>
            </div>

            <div className={cn('p-5 rounded-[24px] border transition-all', isCoupleEnabled ? 'bg-pink-500/10 border-pink-500/20' : 'bg-black/5 dark:bg-zinc-950 border-black/5 dark:border-white/5 opacity-60')}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn('p-2.5 rounded-xl', isCoupleEnabled ? 'bg-pink-500/20 text-pink-500 shadow-inner' : 'bg-black/10 dark:bg-zinc-800 text-muted-foreground')}><Users className="w-5 h-5" /></div>
                  <div>
                    <Label className="text-xs font-black uppercase tracking-tighter text-foreground">Dividir no Casal?</Label>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest mt-0.5">Sincroniza automaticamente</p>
                  </div>
                </div>
                <Switch checked={formData.isShared} onCheckedChange={(checked) => { playClick(); setFormData({ ...formData, isShared: checked }); }} disabled={!isCoupleEnabled || !groupData?.guest?.uid} className="data-[state=checked]:bg-pink-500" />
              </div>
            </div>
          </div>

          <Button onClick={handleSaveDebt} className="w-full h-16 bg-primary text-black font-black uppercase text-sm rounded-[24px] shadow-lg active:scale-95 transition-all tracking-[0.2em]">
             {editingDebtId ? 'Salvar Mudanças' : 'Cadastrar Dívida'}
          </Button>
        </div>
      </Modal>

      <ReceiptScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} onScanComplete={handleScanComplete} initialMode="expense" />

      {/* MODAL PAGAMENTO PESSOAL */}
      <Modal isOpen={!!personalPayConfirm} onClose={() => { playClick(); setPersonalPayConfirm(null); }} title="CONFIRMAR">
          <div className="space-y-6 py-5 text-center">
            <div className="w-20 h-20 bg-emerald-500/10 rounded-[28px] flex items-center justify-center mx-auto border border-emerald-500/30">
              <CheckCircle2 className="text-emerald-500 w-10 h-10"/>
            </div>
            <div>
               <p className="text-xl font-black text-foreground uppercase tracking-tight">{personalPayConfirm?.name}</p>
               <p className="text-3xl font-black text-emerald-500 mt-2">{formatCurrency(personalPayConfirm?.value || 0, 'pt-BR', 'BRL')}</p>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6">
               <Button variant="ghost" onClick={() => { playClick(); setPersonalPayConfirm(null); }} className="h-14 rounded-[20px] text-muted-foreground font-black uppercase">Sair</Button>
               <Button onClick={executePersonalPay} className="h-14 bg-emerald-500 hover:bg-emerald-600 text-black font-black uppercase rounded-[20px] shadow-lg">Confirmar</Button>
            </div>
          </div>
      </Modal>

      {/* RESTANTE DOS MODAIS */}
      <Modal isOpen={!!personalUnpayConfirm} onClose={() => { playClick(); setPersonalUnpayConfirm(null); }} title="ESTORNAR">
          <div className="space-y-6 py-5 text-center">
            <div className="w-20 h-20 bg-amber-500/10 rounded-[28px] flex items-center justify-center mx-auto border border-amber-500/30">
              <Undo2 className="text-amber-500 w-10 h-10"/>
            </div>
            <div>
               <p className="text-xl font-black text-foreground uppercase tracking-tight">{personalUnpayConfirm?.name}</p>
               <p className="text-xs text-muted-foreground font-bold mt-3 px-4 italic uppercase">Deseja desfazer este pagamento?</p>
            </div>
            <div className="grid grid-cols-2 gap-4 mt-6">
               <Button variant="ghost" onClick={() => { playClick(); setPersonalUnpayConfirm(null); }} className="h-14 rounded-[20px] text-muted-foreground font-black uppercase">Sair</Button>
               <Button onClick={executePersonalUnpay} className="h-14 bg-amber-500 hover:bg-amber-600 text-black font-black uppercase rounded-[20px] shadow-lg">Estornar</Button>
            </div>
          </div>
      </Modal>

      <Modal isOpen={couplePayModalOpen} onClose={() => { playClick(); setCouplePayModalOpen(false); }} title="CASAL">
        <div className="space-y-6 py-2">
          <div className="text-center bg-black/5 dark:bg-zinc-950 p-5 rounded-[28px] border border-purple-500/20">
            <div className="flex items-center justify-center gap-2 mb-2"><Users className="text-purple-400 w-4 h-4"/><p className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Compartilhado</p></div>
            <p className="text-xl font-black text-foreground uppercase tracking-tighter">{couplePayData?.name}</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
             <Button variant={couplePayMode === 'share' ? 'default' : 'outline'} onClick={() => { playClick(); setCouplePayMode('share'); setCouplePayAmount(String(((couplePayData?.installmentValue || 0) / 2).toFixed(2))); }} className={cn("h-14 uppercase font-black text-[11px] rounded-[20px] border-black/10 dark:border-white/10", couplePayMode === 'share' && "bg-primary text-black border-transparent")}>Minha Parte</Button>
             <Button variant={couplePayMode === 'full' ? 'default' : 'outline'} onClick={() => { playClick(); setCouplePayMode('full'); setCouplePayAmount(String(couplePayData?.installmentValue || 0)); }} className={cn("h-14 uppercase font-black text-[11px] rounded-[20px] border-black/10 dark:border-white/10", couplePayMode === 'full' && "bg-emerald-500 text-black border-transparent")}>Total</Button>
          </div>
          <div className="space-y-2">
            <Label className="text-[10px] font-black uppercase text-muted-foreground ml-2">Valor (R$)</Label>
            <Input type="number" value={couplePayAmount} onChange={e => setCouplePayAmount(e.target.value)} className="h-16 bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 text-2xl font-black text-center text-foreground rounded-2xl focus:border-primary" />
          </div>
          <AnimatePresence>
            {couplePayMode === 'share' && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="space-y-2 overflow-hidden">
                <Label className="text-[10px] font-black uppercase text-muted-foreground ml-2">Nota</Label>
                <Input value={couplePayNote} onChange={e => setCouplePayNote(e.target.value)} placeholder="Ex: Enviei via Pix" className="h-14 bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/10 text-sm font-bold text-foreground rounded-2xl" />
              </motion.div>
            )}
          </AnimatePresence>
          <Button onClick={executeCouplePay} className="w-full h-16 bg-primary text-black font-black uppercase rounded-[28px] shadow-lg active:scale-95 transition-all text-sm tracking-[0.2em]">Pagar Agora</Button>
        </div>
      </Modal>

      <Modal isOpen={isResolutionModalOpen} onClose={() => { playClick(); setIsResolutionModalOpen(false); setResolutionStep('select'); }} title="SALDO">
        <div className="py-2 space-y-5">
          <div className="bg-red-500/10 border border-red-500/20 rounded-[28px] p-5 flex gap-4 items-start shadow-inner">
            <AlertTriangle className="w-8 h-8 text-red-500 shrink-0 mt-1 animate-pulse" />
            <div>
              <p className="text-sm font-black text-red-500 uppercase tracking-widest">Caixa Baixo</p>
              <p className="text-xs text-muted-foreground mt-2 font-bold leading-relaxed">Faltam <span className="text-foreground px-1 bg-red-500/20 rounded">{formatCurrency(resolutionData?.missingAmount || 0, 'pt-BR', 'BRL')}</span>.</p>
            </div>
          </div>
          <AnimatePresence mode="wait">
            {resolutionStep === 'select' && (
              <motion.div key="select" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-3">
                <button onClick={() => { playClick(); setResolutionType('income'); setResolutionStep('form'); }} className="w-full p-4 rounded-[24px] border border-black/5 dark:border-white/5 bg-background flex items-center justify-between group active:scale-95 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-500"><Wallet className="w-6 h-6" /></div>
                    <div className="text-left"><p className="text-xs font-black text-foreground uppercase tracking-widest">Renda Extra</p></div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground" />
                </button>
                <button onClick={() => { playClick(); setResolutionType('debt'); setResolutionStep('form'); }} className="w-full p-4 rounded-[24px] border border-black/5 dark:border-white/5 bg-background flex items-center justify-between group active:scale-95 transition-all">
                  <div className="flex items-center gap-4">
                    <div className="p-3 bg-amber-500/10 rounded-xl text-amber-500"><Building2 className="w-6 h-6" /></div>
                    <div className="text-left"><p className="text-xs font-black text-foreground uppercase tracking-widest">Empréstimo</p></div>
                  </div>
                  <ArrowRight className="w-5 h-5 text-muted-foreground" />
                </button>
              </motion.div>
            )}
            {resolutionStep === 'form' && (
              <motion.div key="form" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className="space-y-5">
                <button onClick={() => { playClick(); setResolutionStep('select'); }} className="text-[10px] uppercase font-black text-muted-foreground flex items-center gap-1.5 tracking-widest"><Undo2 className="w-3 h-3" /> Voltar</button>
                <div className="space-y-4 bg-black/5 dark:bg-zinc-950 p-5 rounded-[28px] border border-black/5 dark:border-white/5">
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Descrição</Label>
                    <Input className="bg-background border-black/10 dark:border-white/10 h-14 rounded-2xl font-black uppercase text-foreground" value={resolutionForm.description} onChange={(e) => setResolutionForm({ ...resolutionForm, description: e.target.value })} autoFocus />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-[10px] uppercase font-black text-muted-foreground ml-1">Valor (R$)</Label>
                    <Input type="number" className="bg-background border-black/10 dark:border-white/10 h-14 rounded-2xl font-black text-foreground text-lg" value={resolutionForm.amount} onChange={(e) => setResolutionForm({ ...resolutionForm, amount: e.target.value })} />
                  </div>
                  {resolutionType === 'debt' && (
                    <div className="space-y-1.5">
                      <Label className="text-[10px] uppercase font-black text-amber-500 ml-1">Parcelas (X)</Label>
                      <Input type="number" className="bg-background border-amber-500/20 h-14 rounded-2xl font-black text-foreground text-center" value={resolutionForm.installments} onChange={(e) => setResolutionForm({ ...resolutionForm, installments: e.target.value })} />
                    </div>
                  )}
                </div>
                <Button onClick={handleConfirmResolution} className={cn('w-full h-16 font-black uppercase tracking-[0.2em] rounded-[24px] text-sm shadow-xl', resolutionType === 'income' ? 'bg-emerald-500 text-black' : 'bg-amber-500 text-black')}>Confirmar</Button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </Modal>

    </div>
  );
}
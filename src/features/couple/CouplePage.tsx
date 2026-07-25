// src/features/couple/CouplePage.tsx
// ============================================================================
// CENTRAL DE CASAL ELITE V33.0 — DASHBOARD MULTI-COLUNAS (PC & MOBILE)
// FOCO: TELA DIVIDIDA NO DESKTOP, SALDO LÍQUIDO E METAS EM TEMPO REAL
// ============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { auth } from '@/core/services/firebase';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from './store/useCoupleStore';
import { formatCurrency, generateId, getAppLogo } from '@/core/utils/helpers';
import { playSound, playClick } from '@/lib/sounds'; 
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion'; 
import {
  ArrowRightLeft, CheckCircle2, Copy, DollarSign, Heart, Plus, Trophy, TrendingUp, Wallet,
  AlertTriangle, Settings, RotateCcw, CalendarDays, Wifi, WifiOff, X, Check, PieChart,
  History, ShieldCheck, Info, ChevronRight, UserCircle2, ArrowUpRight, ArrowDownLeft
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { CoupleExportPDF } from '@/components/couple/CoupleExportPDF';
import type { CoupleGoal } from './types';

// --- HELPERS DE ELITE ---
const getDebtTotal = (d: any): number => Number(d?.amount ?? d?.totalValue ?? d?.total ?? d?.value ?? 0);
const getDebtPaid = (d: any): number => {
  if (typeof d?.paidAmount === 'number') return Number(d.paidAmount);
  if (Array.isArray(d?.payments)) return d.payments.reduce((a: number, p: any) => a + Number(p?.amount ?? 0), 0);
  return 0;
}
function monthLabelFromKey(key: string) {
  try { const [y, m] = key.split('-').map(Number); return new Date(y, m - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }).toUpperCase(); } catch { return 'MÊS'; }
}
function safeArray(x: any): any[] { return Array.isArray(x) ? x : (x && typeof x === 'object' ? Object.values(x) : []); }
function paidByUid(debt: any, uid: string | null) { 
    if (!uid) return 0;
    return safeArray(debt?.payments).filter((p: any) => p?.memberUid === uid || p?.paidBy === uid).reduce((acc: number, p: any) => acc + Number(p?.amount ?? 0), 0); 
}

export default function CouplePage() {
  const {
    activeGroupId, groupData, myRole, addDebt, removeDebt, payDebt, unpayDebt, addSettlement, confirmSettlement,
    createGroup, joinGroup, addGoal, updateGoal, addGoalContribution, listenToGroup, leaveGroup, coupleMode, setCoupleMode, refreshMemberProfiles,
    computedBalance 
  } = useCoupleStore();
  
  const { user, settings } = useFinanceStore();
  const myUid = auth.currentUser?.uid ?? (user as any)?.id ?? null;

  // LIGAR O MOTOR EM TEMPO REAL
  useEffect(() => { 
    if (activeGroupId) { 
      const unsub = listenToGroup(); 
      refreshMemberProfiles(); 
      return () => unsub(); 
    } 
  }, [activeGroupId, listenToGroup, refreshMemberProfiles]);

  // --- LÓGICA DE PERSONAS ---
  const resolvedRole = useMemo(() => {
    if (!groupData || !myUid) return myRole ?? 'owner';
    return groupData.owner?.uid === myUid ? 'owner' : 'guest';
  }, [groupData, myUid, myRole]);

  const me = resolvedRole === 'owner' ? groupData?.owner : groupData?.guest;
  const partner = resolvedRole === 'owner' ? groupData?.guest : groupData?.owner;
  const partnerUid = partner?.uid || (resolvedRole === 'owner' ? groupData?.guest?.uid : groupData?.owner?.uid);
  const partnerName = partner?.name?.split(' ')[0] || (coupleMode === 'offline' ? 'Parceiro' : 'Aguardando');
  const myAvatarSrc = me?.photoUrl || (user as any)?.avatarImage || '';
  
  // --- ESTADOS ---
  const [activeTab, setActiveTab] = useState<'debts' | 'settlements' | 'goals' | 'history'>('debts');
  const [selectedMonth, setSelectedMonth] = useState(() => {
     const now = new Date();
     return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  });
  
  const [isCoupleSettingsOpen, setIsCoupleSettingsOpen] = useState(false);
  const [isPayDebtOpen, setIsPayDebtOpen] = useState(false);
  const [isUndoConfirmOpen, setIsUndoConfirmOpen] = useState(false);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);

  const [undoData, setUndoData] = useState<{ type: 'debt' | 'goal'; parentId: string; itemId: string; amount?: number } | null>(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleNote, setSettleNote] = useState('');
  const [settlePayer, setSettlePayer] = useState<'me' | 'partner'>('me');
  
  const [selectedDebt, setSelectedDebt] = useState<any | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payNote, setPayNote] = useState('');
  const [selectedGoal, setSelectedGoal] = useState<any | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositWho, setDepositWho] = useState<'owner' | 'guest'>('owner');

  const activeDebts = safeArray(groupData?.debts).filter((d: any) => (getDebtTotal(d) - getDebtPaid(d)) > 0.01);
  const paidDebts = safeArray(groupData?.debts).filter((d: any) => (getDebtTotal(d) - getDebtPaid(d)) <= 0.01);

  // 🧠 CÁLCULO DE SALDO LÍQUIDO
  const summary = { balance: computedBalance };

  // --- HANDLERS ---
  const handleGoogleLogin = async () => {
    playClick();
    const provider = new GoogleAuthProvider();
    try { 
      await signInWithPopup(auth, provider); 
      playSound('success'); 
      toast.success("Google Sync Ativo!"); 
    } 
    catch { 
      playSound('error' as any); 
      toast.error("Falha ao conectar com Google"); 
    }
  };

  const handleQuickAdjust = () => {
    playClick();
    const val = Math.abs(summary.balance);
    if (val < 0.01) return toast.info("O saldo já está zerado!");
    setActiveTab('settlements');
    setSettleAmount(val.toFixed(2));
    setSettlePayer(summary.balance < 0 ? 'me' : 'partner');
    setSettleNote(summary.balance < 0 ? 'Quitando minha dívida' : 'Lançando o que recebi');
  };

  const handleManualSettlement = async () => {
    if (!settleAmount || !myUid) { playSound('error' as any); return; }
    const payerUid = settlePayer === 'me' ? myUid : partnerUid;
    if (!payerUid) { playSound('error' as any); return toast.error("Parceiro não encontrado"); }

    try {
      await addSettlement({ 
        id: generateId(), amount: Number(settleAmount), paidBy: payerUid, 
        description: settleNote || 'Acerto Financeiro', status: 'pending', createdAt: new Date().toISOString() 
      });
      setSettleAmount(''); setSettleNote('');
      playSound('success');
      toast.success("Solicitação enviada para o parceiro!");
    } catch { toast.error("Erro ao registrar no banco."); }
  };

  const handleConfirmPayDebt = async () => {
    if (!selectedDebt || !myUid) return;
    try {
      await payDebt(selectedDebt.id, parseFloat(payAmount), { kind: 'full', note: payNote || 'Pago pelo app' });
      playSound('success');
      setIsPayDebtOpen(false); 
      toast.success("Pagamento sincronizado!");
    } catch { toast.error("Erro ao processar."); }
  };

  const handleUndoAction = async () => {
    if (!undoData) return;
    try {
      if (undoData.type === 'debt') await unpayDebt(undoData.parentId, undoData.itemId);
      else if (undoData.type === 'goal') {
        const goal = safeArray(groupData?.goals).find(g => g.id === undoData.parentId);
        if (goal) {
          const newSaved = Math.max(0, (goal.savedAmount || 0) - (undoData.amount || 0));
          const newContr = safeArray(goal.contributions).filter(c => c.id !== undoData.itemId);
          await updateGoal(goal.id, { savedAmount: newSaved, contributions: newContr, status: 'active' });
        }
      }
      playSound('delete' as any);
      toast.success("Ação desfeita e saldo recalculado!");
      setIsUndoConfirmOpen(false); setUndoData(null);
    } catch { toast.error("Erro no estorno."); }
  };

  // ============================================================================
  // RENDER: TELAS DE ACESSO (LOGIN / JOIN)
  // ============================================================================
  if (!myUid) return (
    <div className="mx-auto w-full max-w-md px-6 pt-24 text-center space-y-8 animate-in fade-in duration-700 bg-zinc-950 min-h-[100dvh]">
      <div className="w-24 h-24 bg-pink-500/10 rounded-[32px] flex items-center justify-center mx-auto border border-pink-500/20 shadow-[0_0_40px_rgba(236,72,153,0.3)]">
        <Heart className="text-pink-500 fill-pink-500/50 w-12 h-12 animate-pulse" />
      </div>
      <div className="space-y-3">
        <h1 className="text-3xl font-black text-white uppercase tracking-tighter">Nexo Casal</h1>
        <p className="text-zinc-400 text-sm font-medium leading-relaxed">Faça login para conectar o seu app ao celular do seu parceiro(a) e dividir contas em tempo real.</p>
      </div>
      <Button onClick={handleGoogleLogin} className="w-full h-16 bg-white text-black font-black uppercase rounded-[24px] flex gap-3 shadow-xl active:scale-95 transition-transform text-sm">
        <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="G" /> Entrar com Google
      </Button>
    </div>
  );

  if (!activeGroupId) return (
    <div className="mx-auto w-full max-w-md px-6 pt-16 text-center space-y-8 animate-in fade-in duration-700 bg-zinc-950 min-h-[100dvh]">
      <div className="relative mx-auto w-24 h-24">
        <div className="absolute inset-0 bg-pink-500/20 rounded-full animate-ping opacity-50" />
        <div className="absolute inset-2 bg-pink-500/10 rounded-full border border-pink-500/30 flex items-center justify-center backdrop-blur-sm">
          <Heart size={36} className="text-pink-500 fill-pink-500" />
        </div>
      </div>
      <div className="glass-card p-6 space-y-6 border border-white/10 shadow-2xl rounded-[32px] bg-zinc-900/40">
        <Button 
          onClick={() => { playClick(); createGroup(user).then(() => playSound('success')); }} 
          className="w-full h-16 bg-pink-500 text-white font-black uppercase rounded-2xl shadow-lg hover:bg-pink-600 transition-all text-sm tracking-widest"
        >
          CRIAR NOVO GRUPO
        </Button>
        <div className="relative flex items-center gap-3 py-2">
          <div className="flex-1 h-[1px] bg-white/10" />
          <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">OU ENTRAR COM CÓDIGO</span>
          <div className="flex-1 h-[1px] bg-white/10" />
        </div>
        <div className="flex flex-col gap-3">
          <Input id="joinInput" placeholder="CÓDIGO DE 6 LETRAS" className="h-16 text-center font-mono text-xl tracking-[0.2em] bg-black/40 border-white/10 text-white uppercase rounded-2xl focus:border-pink-500" />
          <Button 
            onClick={() => {
              playClick();
              const input = document.getElementById('joinInput') as HTMLInputElement;
              if(input.value.length < 6) return toast.error("O código precisa ter 6 caracteres.");
              joinGroup(input.value.toUpperCase(), user).then(ok => {
                if (ok) { playSound('success'); toast.success("Sincronizado com sucesso! 👩‍❤️‍👨"); } 
                else { playSound('error' as any); toast.error("Código incorreto ou expirado."); }
              });
            }} 
            className="h-16 bg-white text-black font-black px-6 rounded-2xl text-sm"
          >
            CONECTAR AGORA
          </Button>
        </div>
      </div>
    </div>
  );

  // ============================================================================
  // RENDER: PAINEL PRINCIPAL (MODO CASAL ATIVO)
  // ============================================================================
  return (
    // 🔥 MUDANÇA: Max-width expandido para PC (lg:max-w-6xl)
    <div className="mx-auto w-full max-w-md lg:max-w-6xl px-4 pt-4 lg:pt-8 pb-32 animate-in fade-in duration-500 min-h-[100dvh]">
      
      {/* 1. HEADER DE STATUS - UNIFICADO PARA MOBILE E PC */}
      <div className="flex items-center justify-between glass-card p-4 lg:p-6 rounded-[32px] border border-white/5 relative shadow-xl bg-zinc-950/40 mb-6">
        
        {/* PERFIL EU */}
        <div className="flex flex-col items-center gap-2 w-[30%] lg:flex-row lg:w-auto">
          <div className="relative">
            <Avatar className="h-14 w-14 lg:h-16 lg:w-16 border-2 border-primary shadow-lg">
              <AvatarImage src={myAvatarSrc} className="object-cover" />
              <AvatarFallback className="bg-primary text-black font-black uppercase">{me?.name?.slice(0,2) || 'EU'}</AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-1 -right-1 bg-zinc-950 p-1 rounded-full border border-primary/30"><Check size={10} strokeWidth={3} className="text-primary"/></div>
          </div>
          <p className="text-[10px] lg:text-sm font-bold text-white uppercase tracking-tight truncate w-full text-center lg:text-left">{me?.name?.split(' ')[0]}</p>
        </div>

        {/* LOGO CENTRAL E SETTINGS */}
        <div className="flex flex-col items-center justify-center px-1">
          <div className="w-12 h-12 lg:w-16 lg:h-16 bg-zinc-900 rounded-2xl flex items-center justify-center border border-white/5 shadow-inner">
             <img src={getAppLogo()} alt="Foco" className="w-6 h-6 lg:w-8 lg:h-8 object-contain opacity-80" />
          </div>
          <button onClick={() => { playClick(); setIsCoupleSettingsOpen(true); }} className="mt-2 lg:mt-3 p-2 text-zinc-500 hover:text-white transition-colors active:scale-90">
            <Settings size={18} className="lg:w-6 lg:h-6" />
          </button>
        </div>

        {/* PERFIL PARCEIRO */}
        <div className="flex flex-col items-center gap-2 w-[30%] lg:flex-row-reverse lg:w-auto">
          <div className="relative">
            <Avatar className="h-14 w-14 lg:h-16 lg:w-16 border-2 border-zinc-700 shadow-lg">
              <AvatarImage src={partner?.photoUrl || ''} className="object-cover" />
              <AvatarFallback className="bg-zinc-800 text-zinc-500 font-black">P</AvatarFallback>
            </Avatar>
            {!partner?.uid ? (
              <div className="absolute inset-0 bg-black/60 rounded-full flex items-center justify-center backdrop-blur-sm"><WifiOff size={14} className="text-white/70"/></div>
            ) : (
              <div className="absolute -bottom-1 -left-1 bg-zinc-950 p-1 rounded-full border border-emerald-500/30"><Wifi size={10} strokeWidth={3} className="text-emerald-500"/></div>
            )}
          </div>
          <p className="text-[10px] lg:text-sm font-bold text-zinc-400 uppercase tracking-tight truncate w-full text-center lg:text-right">{partnerName}</p>
        </div>
      </div>

      {/* 🔥 MUDANÇA: Container de 2 Colunas para o PC */}
      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">

        {/* ========================================================= */}
        {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
        {/* ========================================================= */}
        <div className="flex-1 w-full space-y-6">
           
           {/* TABS DE NAVEGAÇÃO ELITE (Mobile Only - No PC mostramos tudo ou usamos como âncora) */}
           <div className="flex lg:hidden bg-zinc-950/50 p-1.5 rounded-2xl border border-white/5 shadow-inner">
             {[
               { id: 'debts', label: 'Contas', icon: Wallet, color: 'text-primary' },
               { id: 'settlements', label: 'Acertos', icon: ArrowRightLeft, color: 'text-primary' },
               { id: 'goals', label: 'Sonhos', icon: Trophy, color: 'text-amber-500' },
               { id: 'history', label: 'Pagas', icon: History, color: 'text-zinc-400' }
             ].map((tab) => (
               <button
                 key={tab.id}
                 onClick={() => { playClick(); setActiveTab(tab.id as any); }}
                 className={cn(
                   "flex-1 flex flex-col items-center justify-center gap-1 h-14 rounded-xl text-[10px] font-bold uppercase transition-all duration-200",
                   activeTab === tab.id ? "bg-zinc-800 text-white shadow-lg scale-105" : "text-zinc-500 hover:text-zinc-300"
                 )}
               >
                 <tab.icon size={18} className={activeTab === tab.id ? tab.color : 'opacity-70'} />
                 {tab.label}
               </button>
             ))}
           </div>

           {/* O que é mostrado na Esquerda do PC (Contas Ativas e Histórico) */}
           <div className={cn("space-y-6", "lg:block", activeTab !== 'debts' && activeTab !== 'history' && "hidden")}>
             
             {/* SEÇÃO DÍVIDAS ATIVAS */}
             <div className={cn("space-y-4", "lg:block", activeTab !== 'debts' && "hidden")}>
                <h3 className="text-xs font-black uppercase text-zinc-400 tracking-widest hidden lg:flex items-center gap-2 mb-4"><Wallet size={16}/> Contas Compartilhadas</h3>
                {activeDebts.length === 0 ? (
                    <div className="text-center py-16 border border-dashed border-white/10 rounded-3xl opacity-60 flex flex-col items-center">
                      <CheckCircle2 size={40} className="mb-3 text-zinc-500" strokeWidth={1.5} />
                      <p className="text-xs font-bold uppercase tracking-widest text-zinc-500">Tudo Quitado</p>
                    </div>
                ) : activeDebts.map((debt: any) => {
                    const total = getDebtTotal(debt);
                    const remaining = total - getDebtPaid(debt);
                    
                    const myShareTarget = myRole === 'owner' ? debt?.shares?.u1Share : debt?.shares?.u2Share;
                    const myShare = myShareTarget ?? (total / 2);
                    const paidMe = paidByUid(debt, myUid);
                    const isMeDone = paidMe >= myShare - 0.01;
                    
                    return (
                      <div key={debt.id} className="glass-card p-5 rounded-3xl border border-white/5 bg-zinc-900/40 shadow-md lg:hover:-translate-y-1 transition-transform">
                        <div className="flex justify-between items-start">
                          <div className="min-w-0 flex-1">
                            <h3 className="text-sm font-bold uppercase text-white truncate pr-2">{debt.name}</h3>
                            <div className="mt-1.5">
                                <span className={cn("px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-widest inline-block", isMeDone ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500")}>
                                    {isMeDone ? "Minha Parte Ok" : "Pendente"}
                                </span>
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-lg font-black text-white">{formatCurrency(total, settings.locale, settings.currency)}</p>
                            <p className="text-[10px] font-bold text-zinc-500 uppercase mt-1">Falta <span className="text-primary">{formatCurrency(remaining, settings.locale, settings.currency)}</span></p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 mt-4">
                          <Button 
                            disabled={isMeDone || remaining <= 0}
                            onClick={() => { playClick(); setSelectedDebt(debt); setPayAmount(Math.max(0, myShare - paidMe).toFixed(2)); setPayNote('Minha cota'); setIsPayDebtOpen(true); }}
                            className="h-12 rounded-xl bg-primary/10 text-primary text-[11px] font-bold uppercase hover:bg-primary hover:text-black transition-all"
                          >Minha Parte</Button>
                          <Button 
                            disabled={remaining <= 0}
                            onClick={() => { playClick(); setSelectedDebt(debt); setPayAmount(remaining.toFixed(2)); setPayNote('Quitando total'); setIsPayDebtOpen(true); }}
                            className="h-12 rounded-xl bg-white text-black text-[11px] font-bold uppercase shadow-lg active:scale-95 transition-all"
                          >Quitar Tudo</Button>
                        </div>

                        {/* BOTÕES DE ESTORNO */}
                        {safeArray(debt.payments).length > 0 && (
                            <div className="mt-4 pt-4 border-t border-white/5 flex flex-col gap-2">
                               {safeArray(debt.payments).map((p: any) => (
                                 <button 
                                   key={p.id} 
                                   onClick={() => { playClick(); setUndoData({type:'debt', parentId:debt.id, itemId:p.id}); setIsUndoConfirmOpen(true); }}
                                   className="flex items-center gap-2 px-3 py-2.5 bg-black/40 border border-white/5 rounded-lg text-xs font-medium text-zinc-400 hover:text-red-500 active:scale-[0.98] transition-all w-full text-left"
                                 >
                                   <RotateCcw size={14} /> Estornar R$ {Number(p.amount).toFixed(2)}
                                 </button>
                               ))}
                            </div>
                        )}
                      </div>
                    );
                })}
             </div>

             {/* SEÇÃO HISTÓRICO DE PAGAS (Aparece embaixo das dívidas no PC) */}
             <div className={cn("space-y-4 pt-4 lg:pt-8", "lg:block", activeTab !== 'history' && "hidden")}>
                <h3 className="text-xs font-black uppercase text-zinc-400 tracking-widest hidden lg:flex items-center gap-2 mb-4"><History size={16}/> Histórico Pago</h3>
                {paidDebts.length === 0 ? (
                  <div className="text-center py-16 opacity-50 text-xs font-bold uppercase tracking-widest text-zinc-500">Histórico Vazio</div>
                ) : paidDebts.map((debt: any) => (
                  <div key={debt.id} className="glass-card p-4 rounded-2xl border border-white/5 bg-zinc-900/40">
                    <div className="flex justify-between items-center mb-3">
                      <h3 className="text-sm font-bold uppercase text-zinc-400 truncate pr-2">{debt.name}</h3>
                      <span className="px-2 py-1 rounded text-[9px] font-black bg-emerald-500/10 text-emerald-500 uppercase">QUITADA</span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {safeArray(debt.payments).map((p: any) => (
                        <button key={p.id} onClick={() => { playClick(); setUndoData({type:'debt', parentId:debt.id, itemId:p.id}); setIsUndoConfirmOpen(true); }} className="flex items-center gap-2 px-3 py-2 bg-black/40 rounded-lg text-xs font-medium text-zinc-500 hover:text-red-500 text-left transition-colors w-full">
                          <RotateCcw size={14} /> Reabrir & Estornar R$ {Number(p.amount).toFixed(2)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
             </div>
           </div>

        </div>

        {/* ========================================================= */}
        {/* COLUNA DIREITA (PC EXCLUSIVO) - WEALTH DASHBOARD CASAL */}
        {/* ========================================================= */}
        <div className={cn("w-full lg:w-[400px] xl:w-[450px] shrink-0 space-y-6 lg:sticky lg:top-8 h-fit", "lg:block", activeTab !== 'settlements' && activeTab !== 'goals' && "hidden")}>
           
           {/* CARD DE SALDO LÍQUIDO (Sempre visível no PC no topo da direita) */}
           <div className={cn(
             "glass-card p-6 lg:p-8 rounded-[32px] border transition-all duration-700 shadow-2xl overflow-hidden relative hidden lg:block",
             summary.balance < 0 ? "bg-red-500/5 border-red-500/20" : summary.balance > 0 ? "bg-primary/5 border-primary/20" : "bg-emerald-500/5 border-emerald-500/20"
           )}>
             <div className="flex justify-between items-start relative z-10">
               <div className="space-y-1">
                 <div className="flex items-center gap-2 mb-2">
                    {summary.balance < 0 ? <ArrowDownLeft size={20} className="text-red-500"/> : summary.balance > 0 ? <ArrowUpRight size={20} className="text-primary"/> : <CheckCircle2 size={20} className="text-emerald-500" />}
                    <p className="text-xs font-bold uppercase text-white tracking-widest">
                      {summary.balance < 0 ? "Você deve pagar" : summary.balance > 0 ? "Você tem a receber" : "Tudo Quitado"}
                    </p>
                 </div>
                 <h2 className={cn("text-5xl font-black tracking-tighter truncate max-w-[250px]", summary.balance < 0 ? "text-red-500" : summary.balance > 0 ? "text-primary" : "text-emerald-500")}>
                   {formatCurrency(Math.abs(summary.balance), settings.locale, settings.currency)}
                 </h2>
               </div>
               <Button 
                 onClick={handleQuickAdjust} 
                 className="h-14 w-14 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center shrink-0"
               >
                 <ArrowRightLeft className="w-6 h-6 text-white" />
               </Button>
             </div>
             <PieChart className="absolute -bottom-8 -right-8 w-40 h-40 text-white opacity-5 rotate-12" />
           </div>

           {/* CONTEÚDO ACERTOS (Mobile Render / PC Render) */}
           <div className={cn("space-y-4", "lg:block", activeTab !== 'settlements' && "hidden")}>
             <h3 className="text-xs font-black uppercase text-zinc-400 tracking-widest hidden lg:flex items-center gap-2 mb-4"><ArrowRightLeft size={16}/> Acertos Manuais</h3>
             
             {/* O CARD de Lançar Gasto */}
             <div className="glass-card p-5 rounded-3xl border border-white/5 space-y-4 bg-zinc-900/40">
                <div className="flex items-center gap-2 text-white font-bold text-xs uppercase"><Plus size={16} className="text-primary"/> Lançar Gasto Mútuo</div>
                
                <div className="grid grid-cols-2 gap-3">
                    <Button 
                      variant={settlePayer === 'me' ? 'default' : 'outline'}
                      onClick={() => { playClick(); setSettlePayer('me'); }}
                      className={cn("h-12 rounded-xl font-bold uppercase text-xs border-white/10", settlePayer === 'me' ? "bg-primary text-black border-transparent" : "bg-black/40 text-zinc-500")}
                    >Eu Paguei</Button>
                    <Button 
                      variant={settlePayer === 'partner' ? 'default' : 'outline'}
                      onClick={() => { playClick(); setSettlePayer('partner'); }}
                      className={cn("h-12 rounded-xl font-bold uppercase text-xs border-white/10", settlePayer === 'partner' ? "bg-white text-black border-transparent" : "bg-black/40 text-zinc-500")}
                    >{partnerName}</Button>
                </div>

                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500"/>
                    <Input type="number" value={settleAmount} onChange={e => setSettleAmount(e.target.value)} placeholder="0,00" className="h-14 pl-12 bg-black/40 text-xl font-black rounded-xl border-white/10 text-white focus:border-primary" />
                  </div>
                  <Button onClick={handleManualSettlement} className="h-14 w-14 bg-primary text-black rounded-xl active:scale-95 transition-transform"><Check size={24} strokeWidth={3}/></Button>
                </div>
                <Input value={settleNote} onChange={e => setSettleNote(e.target.value)} placeholder="Motivo (Ex: Mercado, Uber...)" className="h-12 bg-black/40 border border-white/10 text-sm font-medium rounded-xl px-4 focus:border-primary text-white" />
             </div>

             {/* Aguardando Confirmação */}
             <div className="space-y-3">
                <div className="flex items-center justify-between px-1 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                   <p>Aguardando Confirmação</p>
                   <span className="bg-zinc-800 text-white px-2 py-0.5 rounded-full">{safeArray(groupData?.settlements).filter(s => s.status === 'pending').length}</span>
                </div>
                {safeArray(groupData?.settlements).filter(s => s.status === 'pending').map((st: any) => (
                    <div key={st.id} className="glass-card p-4 rounded-2xl border border-white/10 flex items-center justify-between bg-zinc-900/50">
                      <div className="min-w-0 flex-1 pr-3">
                        <p className="text-sm font-bold text-white truncate">{st.description}</p>
                        <p className="text-[10px] text-zinc-400 font-medium mt-1 uppercase">
                          {st.paidBy === myUid ? 'Você enviou' : `${partnerName} enviou`} • <span className="text-primary font-bold ml-1">{formatCurrency(st.amount, settings.locale, settings.currency)}</span>
                        </p>
                      </div>
                      {st.paidBy !== myUid ? (
                        <Button onClick={() => { playSound('success'); confirmSettlement(st.id); }} className="h-10 px-4 bg-primary text-black text-[10px] font-bold uppercase rounded-lg active:scale-95">Confirmar</Button>
                      ) : (
                        <div className="flex flex-col items-center gap-1 text-amber-500 text-[10px] font-bold uppercase opacity-80">
                          <History size={16}/> Pendente
                        </div>
                      )}
                    </div>
                ))}
             </div>
           </div>

           {/* CONTEÚDO SONHOS/METAS (Mobile Render / PC Render) */}
           <div className={cn("space-y-4", "lg:block", activeTab !== 'goals' && "hidden")}>
              <h3 className="text-xs font-black uppercase text-amber-500 tracking-widest hidden lg:flex items-center gap-2 mb-4"><Trophy size={16}/> Sonhos do Casal</h3>
              
              {safeArray(groupData?.goals).length === 0 ? (
                <div className="text-center py-16 opacity-60">
                  <Trophy className="w-12 h-12 text-zinc-500 mx-auto mb-3" />
                  <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Nenhum Sonho Cadastrado</p>
                </div>
              ) : safeArray(groupData?.goals).map((goal: any) => {
                  const target = Number(goal.targetAmount || 1); const saved = Number(goal.savedAmount || 0); const pct = Math.min(100, Math.round((saved/target)*100));
                  return (
                    <div key={goal.id} className="glass-card p-5 rounded-3xl border border-amber-500/20 space-y-4 shadow-lg bg-amber-500/5">
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="text-base font-bold text-amber-500 uppercase">{goal.name}</h4>
                          <p className="text-[10px] font-medium text-zinc-400 mt-1">Meta: {formatCurrency(target, settings.locale, settings.currency)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-2xl font-black text-white">{pct}%</p>
                        </div>
                      </div>
                      <div className="h-3 w-full bg-black/40 rounded-full overflow-hidden p-0.5">
                         <div className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-1000" style={{ width: `${pct}%` }} />
                      </div>
                      <Button onClick={() => { playClick(); setSelectedGoal(goal); setIsDepositOpen(true); }} className="w-full h-12 bg-amber-500 text-black rounded-xl text-xs font-bold uppercase hover:bg-amber-400 active:scale-95 transition-all">Depositar Conjunto</Button>
                      
                      {safeArray(goal.contributions).length > 0 && (
                        <div className="flex flex-col gap-2 pt-3 border-t border-amber-500/10">
                           {safeArray(goal.contributions).map((c: any) => (
                             <button key={c.id} onClick={() => { playClick(); setUndoData({type:'goal', parentId:goal.id, itemId:c.id, amount:c.amount}); setIsUndoConfirmOpen(true); }} className="px-3 py-2 bg-black/40 border border-white/5 rounded-lg text-xs font-medium text-zinc-400 hover:text-red-500 text-left w-full transition-colors">
                               Estornar R$ {Number(c.amount).toFixed(2)}
                             </button>
                           ))}
                        </div>
                      )}
                    </div>
                  );
              })}
           </div>

        </div>
      </div>

      {/* RODAPÉ: EXTRATO PDF */}
      <div className="flex justify-center pt-8 lg:pt-12 pb-6 w-full max-w-lg mx-auto">
        <div className="glass-card p-4 rounded-2xl border border-white/5 flex items-center gap-4 cursor-pointer hover:bg-white/5 transition-all active:scale-95">
          <div className="flex flex-col text-right">
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-wider mb-0.5">Extrato do Mês</p>
            <p className="text-xs font-black text-white uppercase">{monthLabelFromKey(selectedMonth)}</p>
          </div>
          <div className="h-8 w-[1px] bg-white/10" />
          <CoupleExportPDF selectedMonth={selectedMonth} />
        </div>
      </div>

      {/* ============================================================================
          MODAIS DE CONTROLE (Mantidos inalterados, apenas visual de luxo)
          ============================================================================ */}
      <Modal isOpen={isUndoConfirmOpen} onClose={() => { playClick(); setIsUndoConfirmOpen(false); }} title="DESFAZER AÇÃO?">
        <div className="space-y-5 py-4 text-center">
          <div className="mx-auto w-20 h-20 bg-red-500/10 rounded-3xl flex items-center justify-center border border-red-500/30 animate-pulse"><AlertTriangle className="text-red-500 w-10 h-10" /></div>
          <div>
            <h3 className="text-lg font-black text-white uppercase">Aviso de Estorno</h3>
            <p className="text-xs text-zinc-400 px-2 mt-2 font-medium">O valor será removido e o saldo líquido será recalculado para ambos na mesma hora.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-4">
            <Button variant="ghost" className="h-14 rounded-xl text-zinc-400 font-bold uppercase border-white/10" onClick={() => setIsUndoConfirmOpen(false)}>CANCELAR</Button>
            <Button className="h-14 bg-red-500 text-white font-bold uppercase rounded-xl" onClick={handleUndoAction}>ESTORNAR</Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={isPayDebtOpen} onClose={() => { playClick(); setIsPayDebtOpen(false); }} title="PAGAMENTO">
        <div className="space-y-5 py-4">
          <div className="text-center bg-black/40 p-4 rounded-2xl border border-white/5">
            <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Dívida</p>
            <p className="text-lg font-black text-primary uppercase mt-1">{selectedDebt?.name}</p>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-400">Valor (R$)</Label>
            <Input type="number" value={payAmount} onChange={e => setPayAmount(e.target.value)} className="h-14 bg-black/40 border-white/10 text-2xl font-black text-center text-white rounded-xl focus:border-primary" autoFocus />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-bold text-zinc-400">Comprovante / Nota</Label>
            <Input value={payNote} onChange={e => setPayNote(e.target.value)} placeholder="Ex: Paguei via Pix" className="h-14 bg-black/40 border-white/10 text-sm font-medium rounded-xl px-4 text-white focus:border-primary" />
          </div>
          <Button onClick={handleConfirmPayDebt} className="w-full h-14 bg-primary text-black font-bold uppercase rounded-xl mt-2 active:scale-95">SINCRONIZAR PAGAMENTO</Button>
        </div>
      </Modal>

      <Modal isOpen={isDepositOpen} onClose={() => { playClick(); setIsDepositOpen(false); }} title="DEPOSITAR">
        <div className="space-y-5 py-4 text-center">
          <p className="text-xl font-black text-amber-500 uppercase">{selectedGoal?.name}</p>
          <div className="space-y-2 mt-4">
            <Label className="text-xs font-bold text-zinc-400 text-left block">Quem depositou?</Label>
            <div className="grid grid-cols-2 gap-3">
              <Button variant={depositWho === 'owner' ? 'default' : 'outline'} onClick={() => { playClick(); setDepositWho('owner'); }} className={cn('h-12 rounded-xl font-bold uppercase text-xs', depositWho === 'owner' ? 'bg-primary text-black' : 'bg-black/40 text-white')}>EU</Button>
              <Button variant={depositWho === 'guest' ? 'default' : 'outline'} onClick={() => { playClick(); setDepositWho('guest'); }} disabled={!groupData?.guest} className={cn('h-12 rounded-xl font-bold uppercase text-xs', depositWho === 'guest' ? 'bg-amber-500 text-black' : 'bg-black/40 text-white')}>PARCEIRO</Button>
            </div>
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-zinc-400 text-left block">Valor (R$)</Label>
            <Input type="number" value={depositAmount} onChange={e => setDepositAmount(e.target.value)} className="h-14 bg-black/40 border-white/10 text-2xl font-black text-center text-emerald-500 rounded-xl focus:border-amber-500" placeholder="0,00" />
          </div>
          <Button onClick={async () => { if (!depositAmount || !selectedGoal) return; await addGoalContribution(selectedGoal.id, Number(depositAmount), depositWho); playSound('success'); toast.success("Depósito sincronizado!"); setIsDepositOpen(false); setDepositAmount(''); }} className="w-full h-14 bg-amber-500 text-black font-bold uppercase rounded-xl active:scale-95 mt-2">
            GUARDAR DINHEIRO
          </Button>
        </div>
      </Modal>

      <Modal isOpen={isCoupleSettingsOpen} onClose={() => { playClick(); setIsCoupleSettingsOpen(false); }} title="CONEXÃO DO CASAL">
        <div className="space-y-5 py-4">
           <div className="bg-black/40 p-5 rounded-2xl border border-white/5 space-y-3 text-center">
              <Label className="text-xs font-bold uppercase text-zinc-400 block">Código de Convite</Label>
              <div className="flex gap-2">
                <Input readOnly value={activeGroupId || ''} className="font-mono text-center tracking-widest bg-black/60 h-14 text-lg font-bold border-white/10 text-white rounded-xl flex-1" />
                <Button size="icon" className="h-14 w-14 rounded-xl bg-primary text-black active:scale-95" onClick={() => { playSound('success'); navigator.clipboard.writeText(activeGroupId!); toast.success("Copiado!"); }}><Copy size={20}/></Button>
              </div>
              <p className="text-[10px] text-zinc-500 uppercase mt-2">Envie para o celular do parceiro(a)</p>
           </div>
           <Button variant="destructive" onClick={() => { playSound('error' as any); setIsCoupleSettingsOpen(false); setIsLeaveOpen(true); }} className="w-full h-14 uppercase font-bold text-xs rounded-xl border border-red-500/20 active:scale-95">
             DESCONECTAR CASAL
           </Button>
        </div>
      </Modal>

    </div>
  );
}
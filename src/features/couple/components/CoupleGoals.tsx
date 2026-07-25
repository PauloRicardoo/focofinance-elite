// src/features/couple/components/CoupleGoals.tsx

import { useState } from 'react';
import { Target, Plus, DollarSign, Trophy, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Modal } from '@/components/ui/modal';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { formatCurrency, generateId } from '@/core/utils/helpers';
import { toast } from 'sonner';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { playSound } from '@/lib/sounds';
import { cn } from '@/lib/utils';
import type { CoupleGoal, MemberPayment, MemberRole } from '@/features/couple/types';

export function CoupleGoals() {
  const { settings } = useFinanceStore();
  const { groupData, activeGroupId, addGoal, updateGoal, myRole } = useCoupleStore();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isDepositOpen, setIsDepositOpen] = useState(false);
  const [selectedGoal, setSelectedGoal] = useState<CoupleGoal | null>(null);

  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState('');

  const [depositAmount, setDepositAmount] = useState('');
  const [depositWho, setDepositWho] = useState<MemberRole>('owner');

  if (!activeGroupId || !groupData) return null;

  const goals = groupData.goals || [];
  const hasGuest = Boolean(groupData.guest?.uid);

  const ownerUid = groupData.owner?.uid;
  const guestUid = groupData.guest?.uid;

  const sumContribByRole = (contribs: MemberPayment[] | undefined, role: MemberRole) => {
    const list = Array.isArray(contribs) ? contribs : [];
    return list.reduce((acc, p) => acc + (p?.role === role ? Number(p.amount || 0) : 0), 0);
  };

  const handleCreateGoal = async () => {
    if (!newGoalTitle.trim() || !newGoalTarget) return toast.error('Preencha o nome e o valor!');

    const targetVal = Number(newGoalTarget);
    if (!Number.isFinite(targetVal) || targetVal <= 0) return toast.error('Valor alvo inválido');

    const newGoal: CoupleGoal = {
      id: generateId(),
      name: newGoalTitle.trim(),
      targetAmount: Number(targetVal.toFixed(2)),
      savedAmount: 0,
      isShared: true,
      contributions: [],
      status: 'active',
      createdAt: new Date().toISOString()
    };

    try {
      await addGoal(newGoal);
      toast.success('Meta criada! Vamos poupar! 🚀');
      playSound('success');

      setIsCreateOpen(false);
      setNewGoalTitle('');
      setNewGoalTarget('');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao criar meta.');
    }
  };

  const handleDeposit = async () => {
    if (!depositAmount || !selectedGoal) return;

    const amount = Number(depositAmount);
    if (!Number.isFinite(amount) || amount <= 0.01) return toast.error('Valor inválido');

    if (depositWho === 'guest' && !hasGuest) return toast.error('Ainda não há parceiro no grupo.');

    const depositorUid = depositWho === 'owner' ? ownerUid : guestUid;
    if (!depositorUid) return toast.error('Não foi possível identificar quem está depositando.');

    const nowIso = new Date().toISOString();

    const payment: MemberPayment = {
      id: `goalpay_${Date.now()}`,
      memberUid: depositorUid,
      role: depositWho,
      amount: Number(amount.toFixed(2)),
      createdAt: nowIso,
      referenceId: selectedGoal.id
    };

    const currentSaved = Number(selectedGoal.savedAmount || 0);
    const newSaved = Number((currentSaved + payment.amount).toFixed(2));

    const target = Number(selectedGoal.targetAmount || 0);
    const wasCompleted = currentSaved >= target - 0.01;
    const isCompleted = target > 0 && newSaved >= target - 0.01;

    const updatedContribs = [...(selectedGoal.contributions || []), payment];

    try {
      await updateGoal(selectedGoal.id, {
        savedAmount: newSaved,
        contributions: updatedContribs,
        status: isCompleted ? 'completed' : 'active',
        completedAt: isCompleted ? (selectedGoal.completedAt || nowIso) : selectedGoal.completedAt
      });

      const progressNow = target > 0 ? (newSaved / target) * 100 : 0;
      const progressBefore = target > 0 ? (currentSaved / target) * 100 : 0;

      if (isCompleted && !wasCompleted) {
        toast.success(`PARABÉNS! A meta "${selectedGoal.name}" foi atingida! 🎉🏆`, { duration: 5000 });
        playSound('levelUp');
      } else if (progressNow >= 50 && progressBefore < 50) {
        toast.success('Metade do caminho! Continuem assim! 💪');
        playSound('success');
      } else {
        toast.success(`Depósito de ${formatCurrency(payment.amount, settings.locale, settings.currency)} registrado!`);
        playSound('save');
      }

      setIsDepositOpen(false);
      setDepositAmount('');
    } catch (e) {
      console.error(e);
      toast.error('Erro ao depositar.');
    }
  };

  return (
    <div className="space-y-4 pb-6 animate-in fade-in slide-in-from-right-4">
      <Button
        onClick={() => setIsCreateOpen(true)}
        className="w-full h-12 bg-white/5 border border-dashed border-white/20 hover:bg-white/10 rounded-xl flex items-center justify-center gap-2 text-zinc-400 font-bold uppercase text-[10px] tracking-widest transition-all"
      >
        <Plus className="w-4 h-4" /> Nova Meta Compartilhada
      </Button>

      {goals.length === 0 ? (
        <div className="text-center py-10 opacity-50">
          <Target className="w-10 h-10 mx-auto mb-2 text-zinc-600" />
          <p className="text-[10px] uppercase font-bold text-muted-foreground">Nenhum sonho cadastrado ainda</p>
        </div>
      ) : (
        <div className="space-y-4">
          {goals.map((goal) => {
            const target = Number(goal.targetAmount) || 1;
            const saved = Number(goal.savedAmount) || 0;

            const progress = Math.min(100, (saved / target) * 100);
            const isCompleted = saved >= target - 0.01 || goal.status === 'completed';

            const cOwner = sumContribByRole(goal.contributions, 'owner');
            const cGuest = sumContribByRole(goal.contributions, 'guest');

            const totalContrib = cOwner + cGuest;
            const pOwner = totalContrib > 0 ? (cOwner / totalContrib) * 100 : 0;
            const pGuest = totalContrib > 0 ? (cGuest / totalContrib) * 100 : 0;

            return (
              <div
                key={goal.id}
                className={cn(
                  'glass-card p-5 border-l-4 rounded-xl relative overflow-hidden group transition-all',
                  isCompleted ? 'border-emerald-500 bg-emerald-950/10' : 'border-blue-500 bg-zinc-900/40'
                )}
              >
                {isCompleted && (
                  <div className="absolute top-0 right-0 p-2">
                    <Trophy className="w-6 h-6 text-emerald-500 animate-bounce" />
                  </div>
                )}

                <div className="flex justify-between items-start mb-3 relative z-10">
                  <div>
                    <h3
                      className={cn(
                        'font-black text-sm uppercase tracking-tight',
                        isCompleted ? 'text-emerald-400' : 'text-blue-400'
                      )}
                    >
                      {goal.name}
                    </h3>
                    <p className="text-[9px] text-zinc-400 font-bold mt-0.5">
                      Alvo: {formatCurrency(target, settings.locale, settings.currency)}
                    </p>
                  </div>

                  <div className="text-right pr-8">
                    <p className="font-display font-black text-lg text-white">
                      {formatCurrency(saved, settings.locale, settings.currency)}
                    </p>
                    <p className="text-[8px] text-muted-foreground uppercase font-bold">{progress.toFixed(0)}% Alcançado</p>
                  </div>
                </div>

                <div className="h-2.5 bg-zinc-800 rounded-full overflow-hidden mb-4 border border-white/5 relative">
                  <div
                    className={cn(
                      'h-full transition-all duration-1000 shadow-lg',
                      isCompleted ? 'bg-emerald-500' : 'bg-blue-500'
                    )}
                    style={{ width: `${progress}%` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="bg-zinc-800/50 p-2 rounded-lg flex items-center gap-2 border border-white/5">
                    <Avatar className="w-6 h-6 border border-white/10">
                      <AvatarImage src={groupData.owner.avatarIcon} />
                      <AvatarFallback className="text-[8px] bg-zinc-700">
                        {groupData.owner.name?.[0] || '1'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-[7px] text-zinc-400 uppercase font-bold truncate">
                        {groupData.owner.name?.split(' ')[0]} ({pOwner.toFixed(0)}%)
                      </p>
                      <p className="text-[10px] font-black text-white leading-none mt-0.5">
                        {formatCurrency(cOwner, settings.locale, settings.currency)}
                      </p>
                    </div>
                  </div>

                  <div className="bg-zinc-800/50 p-2 rounded-lg flex items-center gap-2 border border-white/5">
                    <Avatar className="w-6 h-6 border border-white/10">
                      <AvatarImage src={groupData.guest?.avatarIcon} />
                      <AvatarFallback className="text-[8px] bg-zinc-700">
                        {groupData.guest?.name?.[0] || '2'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="text-[7px] text-zinc-400 uppercase font-bold truncate">
                        {groupData.guest?.name?.split(' ')[0] || 'Parceiro'} ({pGuest.toFixed(0)}%)
                      </p>
                      <p className="text-[10px] font-black text-white leading-none mt-0.5">
                        {formatCurrency(cGuest, settings.locale, settings.currency)}
                      </p>
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => {
                    setSelectedGoal(goal);
                    setIsDepositOpen(true);
                    setDepositWho(myRole || 'owner');
                  }}
                  className={cn(
                    'w-full h-10 border font-bold uppercase text-[9px] tracking-widest transition-all',
                    isCompleted
                      ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20 hover:bg-emerald-500/20'
                      : 'bg-blue-500/10 text-blue-400 border-blue-500/20 hover:bg-blue-500/20'
                  )}
                >
                  {isCompleted ? <Sparkles className="w-3 h-3 mr-2" /> : <DollarSign className="w-3 h-3 mr-1" />}
                  {isCompleted ? 'Adicionar Bônus' : 'Adicionar Dinheiro'}
                </Button>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Nova Meta">
        <div className="space-y-4 py-2">
          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-zinc-400">Nome do Objetivo</Label>
            <Input
              className="bg-white/5 border-white/10"
              placeholder="Ex: Viagem, Carro, Casamento..."
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              autoFocus
            />
          </div>

          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-zinc-400">Valor Alvo (R$)</Label>
            <Input
              className="bg-white/5 border-white/10 font-bold"
              type="number"
              placeholder="0.00"
              value={newGoalTarget}
              onChange={(e) => setNewGoalTarget(e.target.value)}
            />
          </div>

          <Button
            onClick={handleCreateGoal}
            className="w-full h-12 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase mt-2"
          >
            Criar Meta Compartilhada
          </Button>
        </div>
      </Modal>

      <Modal isOpen={isDepositOpen} onClose={() => setIsDepositOpen(false)} title="Depositar">
        <div className="space-y-5 py-2">
          <div className="text-center">
            <p className="text-[10px] font-bold text-muted-foreground uppercase">Meta</p>
            <p className="text-sm font-black uppercase text-blue-400">{selectedGoal?.name}</p>
          </div>

          <div className="space-y-2">
            <Label className="text-[10px] uppercase font-bold text-zinc-400">Quem está guardando?</Label>

            <div className="grid grid-cols-2 gap-3">
              <Button
                type="button"
                variant={depositWho === 'owner' ? 'default' : 'outline'}
                onClick={() => setDepositWho('owner')}
                className={cn(
                  'h-12 border-white/10',
                  depositWho === 'owner' ? 'bg-primary text-black' : 'bg-transparent text-muted-foreground'
                )}
              >
                {groupData.owner.name?.split(' ')[0] || 'Owner'}
              </Button>

              <Button
                type="button"
                variant={depositWho === 'guest' ? 'default' : 'outline'}
                onClick={() => setDepositWho('guest')}
                disabled={!hasGuest}
                className={cn(
                  'h-12 border-white/10',
                  depositWho === 'guest' ? 'bg-purple-500 text-white' : 'bg-transparent text-muted-foreground'
                )}
              >
                {groupData.guest?.name?.split(' ')[0] || 'Parceiro'}
              </Button>
            </div>
          </div>

          <div className="space-y-1">
            <Label className="text-[10px] uppercase font-bold text-zinc-400">Valor (R$)</Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                className="bg-white/5 border-white/10 text-lg font-bold pl-9 h-12"
                type="number"
                placeholder="0.00"
                value={depositAmount}
                onChange={(e) => setDepositAmount(e.target.value)}
                autoFocus
              />
            </div>
          </div>

          <Button
            onClick={handleDeposit}
            className="w-full h-12 bg-green-600 hover:bg-green-500 text-white font-black uppercase mt-2 shadow-lg shadow-green-900/20"
          >
            Confirmar Depósito
          </Button>

          <div className="text-[10px] text-muted-foreground font-bold text-center pt-1">
            {selectedGoal?.targetAmount ? (
              <span>Alvo: {formatCurrency(Number(selectedGoal.targetAmount), settings.locale, settings.currency)}</span>
            ) : null}
          </div>
        </div>
      </Modal>
    </div>
  );
}

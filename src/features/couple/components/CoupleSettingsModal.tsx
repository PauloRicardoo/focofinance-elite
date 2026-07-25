// src/features/couple/components/CoupleSettingsModal.tsx
// VERSÃO FINAL V4 — compatível com useCoupleStore + CoupleGroup (sem coupleMode legado)

import { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  UserPlus,
  Copy,
  Zap,
  UserCircle2,
  Check,
  LogOut,
  Loader2,
  RefreshCw,
  AlertTriangle,
  Trash2,
  Crown,
  UserMinus,
  ArrowLeftRight
} from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { formatCurrency, getAppLogo } from '@/core/utils/helpers';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  settings: any;
}

export function CoupleSettingsModal({ isOpen, onClose, settings }: SettingsProps) {
  const { user } = useFinanceStore() as any;

  const {
    activeGroupId,
    groupData,
    myRole,
    isLoading,
    createGroup,
    joinGroup,
    leaveGroup,
    updateMyProfile,
    kickGuest,
    transferOwnership,
    archiveOrDeleteGroup
  } = useCoupleStore();

  const [inviteCode, setInviteCode] = useState('');

  // Modais de confirmação
  const [showDisconnectAlert, setShowDisconnectAlert] = useState(false);
  const [showDangerAlert, setShowDangerAlert] = useState<null | 'kick' | 'transfer' | 'archive' | 'delete'>(null);

  // Inputs do meu perfil (apenas visual / edição local)
  const [myName, setMyName] = useState('');
  const [myAvatarIcon, setMyAvatarIcon] = useState('');
  const [myIncome, setMyIncome] = useState<number>(0);

  const connected = Boolean(activeGroupId && groupData);
  const hasGuest = Boolean(groupData?.guest?.uid);

  const myProfile = useMemo(() => {
    if (!groupData || !myRole) return null;
    return myRole === 'owner' ? groupData.owner : groupData.guest;
  }, [groupData, myRole]);

  const partnerProfile = useMemo(() => {
    if (!groupData || !myRole) return null;
    return myRole === 'owner' ? groupData.guest : groupData.owner;
  }, [groupData, myRole]);

  const u1Avatar = groupData?.owner?.avatarIcon || getAppLogo();
  const u2Avatar = groupData?.guest?.avatarIcon || (hasGuest ? getAppLogo() : '');

  // Preenche inputs quando abre / quando troca grupo
  useEffect(() => {
    if (!isOpen) return;

    const fallbackName = user?.name || 'Usuário';
    const fallbackAvatar = user?.avatarIcon || user?.avatar || '';
    const fallbackIncome = Number(user?.salary || 0);

    // Se está conectado, usa o perfil do grupo
    if (connected && myProfile) {
      setMyName(myProfile.name || fallbackName);
      setMyAvatarIcon(myProfile.avatarIcon || myProfile.photoUrl || fallbackAvatar || getAppLogo());
      setMyIncome(Number(myProfile.salary ?? myProfile.income ?? fallbackIncome) || 0);
      return;
    }

    // Offline (sem grupo): usa user local
    setMyName(fallbackName);
    setMyAvatarIcon(fallbackAvatar || getAppLogo());
    setMyIncome(fallbackIncome || 0);
  }, [isOpen, connected, myProfile, user]);

  const handleGenerate = async () => {
    if (!user) return toast.error('Usuário não carregado');
    try {
      await createGroup(user);
      toast.success('Grupo criado! Copie o código e envie para seu parceiro.');
    } catch (e) {
      toast.error('Erro ao criar grupo.');
    }
  };

  const handleConnect = async () => {
    if (inviteCode.trim().length < 6) return toast.error('Código curto demais');
    try {
      const ok = await joinGroup(inviteCode.trim().toUpperCase(), user);
      if (!ok) return toast.error('Código inválido, grupo cheio ou falha ao entrar.');
      toast.success('Conectado com sucesso!');
      setInviteCode('');
    } catch (e) {
      toast.error('Erro ao entrar no grupo.');
    }
  };

  const handleCopy = () => {
    if (!activeGroupId) return;
    navigator.clipboard.writeText(activeGroupId);
    toast.info('Código copiado!');
  };

  const forceSyncProfile = async () => {
    if (!connected) return toast.error('Você ainda não está em um grupo.');
    try {
      await updateMyProfile({
        name: myName || user?.name || 'Usuário',
        avatarIcon: myAvatarIcon || user?.avatarIcon || user?.avatar || '',
        photoUrl: myAvatarIcon || user?.avatarIcon || user?.avatar || '',
        salary: Number(myIncome || user?.salary || 0)
      });
      toast.success('Seu perfil foi sincronizado no grupo!');
    } catch (e) {
      toast.error('Falha ao sincronizar perfil.');
    }
  };

  const handleConfirmDisconnect = async () => {
    try {
      await leaveGroup();
      toast.info('Você saiu do grupo.');
      setShowDisconnectAlert(false);
      onClose();
    } catch (e) {
      toast.error('Erro ao sair do grupo.');
    }
  };

  const doKickGuest = async () => {
    try {
      const ok = await kickGuest();
      if (ok) toast.success('Parceiro removido.');
      else toast.error('Não foi possível remover.');
    } finally {
      setShowDangerAlert(null);
    }
  };

  const doTransfer = async () => {
    try {
      const targetUid = groupData?.guest?.uid;
      if (!targetUid) return toast.error('Não há guest para transferir.');
      const ok = await transferOwnership(targetUid);
      if (ok) toast.success('Propriedade transferida.');
      else toast.error('Falha ao transferir.');
    } finally {
      setShowDangerAlert(null);
    }
  };

  const doArchive = async () => {
    try {
      const ok = await archiveOrDeleteGroup(true);
      if (ok) toast.success('Grupo arquivado.');
      else toast.error('Falha ao arquivar.');
    } finally {
      setShowDangerAlert(null);
    }
  };

  const doDelete = async () => {
    try {
      const ok = await archiveOrDeleteGroup(false);
      if (ok) toast.success('Grupo deletado.');
      else toast.error('Falha ao deletar.');
    } finally {
      setShowDangerAlert(null);
    }
  };

  return (
    <>
      <Modal isOpen={isOpen} onClose={onClose} title="CONFIGURAÇÃO CASAL">
        <div className="space-y-6 py-2 pr-2 custom-scrollbar max-h-[80vh] overflow-y-auto">
          {/* 1. STATUS */}
          <div
            className={cn(
              'p-4 rounded-xl border relative overflow-hidden transition-all',
              connected ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-amber-500/5 border-amber-500/30'
            )}
          >
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3">
                <div className={cn('p-2 rounded-lg bg-black/40 shadow-sm', connected ? 'text-emerald-500' : 'text-amber-500')}>
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-muted-foreground tracking-widest">Status</p>
                  <p className={cn('text-xs font-black uppercase tracking-wider', connected ? 'text-emerald-500' : 'text-amber-500')}>
                    {connected ? 'Sincronizado Online' : 'Sem Grupo (Offline)'}
                  </p>
                </div>
              </div>

              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[9px] font-black uppercase px-3 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-lg"
                onClick={() => setShowDisconnectAlert(true)}
                disabled={!connected}
                title={!connected ? 'Você não está conectado a um grupo' : 'Sair do grupo'}
              >
                <LogOut className="w-3 h-3 mr-1" /> Sair
              </Button>
            </div>

            {/* Conectar / Criar */}
            <div className="mt-4 pt-4 border-t border-white/5 relative z-10">
              {!connected ? (
                <div className="space-y-3">
                  <p className="text-[10px] text-center text-muted-foreground font-bold uppercase mb-2">
                    Para sincronizar com seu parceiro:
                  </p>

                  <Button
                    disabled={isLoading}
                    className="w-full h-12 bg-primary text-black font-black uppercase text-xs tracking-widest shadow-lg rounded-xl hover:bg-primary/90"
                    onClick={handleGenerate}
                  >
                    {isLoading ? <Loader2 className="animate-spin w-4 h-4" /> : <><UserPlus className="mr-2 h-4 w-4" /> Criar Grupo Novo</>}
                  </Button>

                  <div className="flex items-center gap-2 my-1">
                    <div className="h-px bg-white/10 flex-1" />
                    <span className="text-[8px] font-bold text-muted-foreground uppercase">Ou entrar com código</span>
                    <div className="h-px bg-white/10 flex-1" />
                  </div>

                  <div className="flex gap-2">
                    <Input
                      placeholder="CÓDIGO"
                      className="h-12 text-center font-black uppercase tracking-[0.3em] text-lg bg-zinc-950 border-white/10 rounded-xl text-white placeholder:text-zinc-700"
                      maxLength={6}
                      value={inviteCode}
                      onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                    />
                    <Button
                      disabled={isLoading}
                      variant="secondary"
                      className="h-12 w-24 font-black uppercase text-xs rounded-xl shadow-lg bg-white text-black hover:bg-zinc-200"
                      onClick={handleConnect}
                    >
                      {isLoading ? <Loader2 className="animate-spin w-4 h-4" /> : 'Entrar'}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-3 animate-in fade-in">
                  <div className="flex-1 bg-zinc-950 p-3 rounded-xl border border-white/10 flex items-center justify-between">
                    <div>
                      <p className="text-[9px] text-muted-foreground font-bold uppercase mb-1">Compartilhe este código:</p>
                      <p className="font-mono text-xl font-black tracking-widest text-primary">{activeGroupId}</p>
                    </div>
                    <Button size="icon" variant="ghost" onClick={handleCopy} className="h-10 w-10 bg-white/5 hover:bg-primary hover:text-black rounded-lg transition-all">
                      <Copy size={16} />
                    </Button>
                  </div>
                  <div className="flex flex-col items-center justify-center text-emerald-500 font-black uppercase text-[8px] tracking-widest animate-pulse px-2 gap-1">
                    <Zap size={16} /> <span>Online</span>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* 2. PERFIS */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1 text-muted-foreground">
              <div className="flex items-center gap-2">
                <UserCircle2 className="w-4 h-4" />
                <p className="text-[10px] font-black uppercase tracking-widest">Perfis</p>
              </div>

              <Button
                variant="ghost"
                size="sm"
                onClick={forceSyncProfile}
                className="h-6 text-[9px] px-2 hover:bg-white/10"
                title="Salvar meu perfil no grupo"
                disabled={!connected}
              >
                <RefreshCw className="w-3 h-3 mr-1" /> Sincronizar
              </Button>
            </div>

            {/* EU */}
            <div className="glass-card p-3 flex items-center gap-4 border-l-4 border-l-primary bg-zinc-900/50 rounded-r-xl">
              <div className="relative">
                <Avatar className="h-12 w-12 border-2 border-primary shadow-lg">
                  <AvatarImage src={myAvatarIcon || getAppLogo()} className="object-cover" />
                  <AvatarFallback className="bg-zinc-800 text-white font-bold">EU</AvatarFallback>
                </Avatar>
                <div className="absolute -bottom-1 -right-1 bg-primary text-black w-5 h-5 rounded-full border-2 border-zinc-950 flex items-center justify-center">
                  <Check size={10} className="stroke-[4px]" />
                </div>
              </div>

              <div className="flex-1 space-y-2">
                <div className="space-y-0.5">
                  <Label className="text-[9px] font-black uppercase text-primary">
                    Seu Nome {myRole ? `(${myRole.toUpperCase()})` : ''}
                  </Label>
                  <Input
                    className="h-9 text-sm font-bold bg-zinc-950 border-white/10 rounded-lg text-white"
                    value={myName}
                    onChange={(e) => setMyName(e.target.value)}
                  />
                </div>

                <div className="flex items-center justify-between bg-black/20 p-1.5 rounded-lg px-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Renda:</span>
                  <Input
                    type="number"
                    className="h-6 w-32 text-xs font-bold bg-zinc-950 border-white/10 rounded px-2 text-right text-green-500"
                    value={String(myIncome || 0)}
                    onChange={(e) => setMyIncome(Number(e.target.value))}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>

            {/* PARCEIRO */}
            <div className={cn('glass-card p-3 flex items-center gap-4 border-l-4 bg-zinc-900/50 rounded-r-xl', connected ? 'border-l-purple-500' : 'border-l-zinc-600 opacity-90')}>
              <div className="relative">
                <Avatar className={cn('h-12 w-12 border-2 shadow-lg', connected ? 'border-purple-500' : 'border-zinc-600')}>
                  <AvatarImage src={(partnerProfile?.avatarIcon || partnerProfile?.photoUrl || getAppLogo()) as string} className="object-cover" />
                  <AvatarFallback className="bg-zinc-800 text-white font-bold">P</AvatarFallback>
                </Avatar>
                {hasGuest && (
                  <div className="absolute -bottom-1 -right-1 bg-purple-500 text-white w-5 h-5 rounded-full border-2 border-zinc-950 flex items-center justify-center">
                    <Check size={10} className="stroke-[4px]" />
                  </div>
                )}
              </div>

              <div className="flex-1 space-y-2">
                <div className="space-y-0.5">
                  <Label className={cn('text-[9px] font-black uppercase', connected ? 'text-purple-400' : 'text-muted-foreground')}>
                    {hasGuest ? 'Parceiro(a)' : 'Aguardando...'}
                  </Label>
                  <Input
                    className="h-9 text-sm font-bold bg-zinc-950 border-white/10 rounded-lg text-white"
                    value={partnerProfile?.name || ''}
                    disabled
                    placeholder={connected ? '—' : 'Sem grupo'}
                  />
                </div>

                <div className="flex items-center justify-between bg-black/20 p-1.5 rounded-lg px-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase">Renda:</span>
                  <span className="text-xs font-black text-purple-400">
                    {formatCurrency(Number(partnerProfile?.salary ?? partnerProfile?.income ?? 0), settings.locale, settings.currency)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* 3. ZONA DE PERIGO (SÓ OWNER) */}
          {connected && myRole === 'owner' && (
            <div className="pt-4 border-t border-white/5 space-y-2">
              <p className="text-[9px] font-bold uppercase text-muted-foreground px-1">Zona de Perigo (Owner)</p>

              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="ghost"
                  className="w-full h-10 bg-red-500/5 hover:bg-red-500/10 text-red-500 border border-red-500/10 font-bold uppercase text-[10px] rounded-lg justify-start px-3"
                  onClick={() => setShowDangerAlert('kick')}
                  disabled={!hasGuest}
                  title={!hasGuest ? 'Não há guest no grupo' : 'Remover guest'}
                >
                  <UserMinus className="w-4 h-4 mr-2" /> Remover Parceiro (Kick)
                </Button>

                <Button
                  variant="ghost"
                  className="w-full h-10 bg-amber-500/5 hover:bg-amber-500/10 text-amber-400 border border-amber-500/10 font-bold uppercase text-[10px] rounded-lg justify-start px-3"
                  onClick={() => setShowDangerAlert('transfer')}
                  disabled={!hasGuest}
                  title={!hasGuest ? 'Não há guest no grupo' : 'Transferir ownership para o guest'}
                >
                  <ArrowLeftRight className="w-4 h-4 mr-2" /> Transferir Ownership
                </Button>

                <Button
                  variant="ghost"
                  className="w-full h-10 bg-zinc-500/5 hover:bg-zinc-500/10 text-muted-foreground border border-white/5 font-bold uppercase text-[10px] rounded-lg justify-start px-3"
                  onClick={() => setShowDangerAlert('archive')}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Arquivar Grupo
                </Button>

                <Button
                  variant="ghost"
                  className="w-full h-10 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 font-bold uppercase text-[10px] rounded-lg justify-start px-3"
                  onClick={() => setShowDangerAlert('delete')}
                >
                  <Trash2 className="w-4 h-4 mr-2" /> Deletar Grupo (Irreversível)
                </Button>
              </div>
            </div>
          )}

          {/* 4. RODAPÉ */}
          <div className="pt-2 border-t border-white/5 space-y-3">
            <Button onClick={onClose} className="w-full h-12 bg-white text-black hover:bg-zinc-200 font-black uppercase tracking-widest rounded-xl text-xs shadow-xl">
              Fechar
            </Button>
          </div>
        </div>
      </Modal>

      {/* ALERTA: SAIR */}
      <Modal isOpen={showDisconnectAlert} onClose={() => setShowDisconnectAlert(false)} title="ATENÇÃO">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-red-500 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold">Você está prestes a sair do grupo</p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium">
            Isso remove sua conexão com o grupo e para a sincronização com seu parceiro.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12 bg-zinc-800 text-white hover:bg-zinc-700" onClick={() => setShowDisconnectAlert(false)}>
              Cancelar
            </Button>
            <Button className="h-12 bg-red-600 hover:bg-red-500 text-white font-bold" onClick={handleConfirmDisconnect}>
              Sim, Sair
            </Button>
          </div>
        </div>
      </Modal>

      {/* ALERTAS: OWNER */}
      <Modal isOpen={showDangerAlert === 'kick'} onClose={() => setShowDangerAlert(null)} title="REMOVER PARCEIRO">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-red-500 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold">Remover o parceiro do grupo</p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium">
            O parceiro será desconectado e o grupo ficará aguardando um novo convidado.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12 bg-zinc-800 text-white hover:bg-zinc-700" onClick={() => setShowDangerAlert(null)}>
              Cancelar
            </Button>
            <Button className="h-12 bg-red-600 hover:bg-red-500 text-white font-bold" onClick={doKickGuest}>
              Confirmar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDangerAlert === 'transfer'} onClose={() => setShowDangerAlert(null)} title="TRANSFERIR OWNERSHIP">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-amber-400 bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
            <Crown className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold">Transferir ownership para o guest</p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium">
            O convidado vira owner e você vira guest.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12 bg-zinc-800 text-white hover:bg-zinc-700" onClick={() => setShowDangerAlert(null)}>
              Cancelar
            </Button>
            <Button className="h-12 bg-amber-500 hover:bg-amber-400 text-black font-bold" onClick={doTransfer}>
              Transferir
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDangerAlert === 'archive'} onClose={() => setShowDangerAlert(null)} title="ARQUIVAR GRUPO">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-zinc-200 bg-zinc-500/10 p-3 rounded-xl border border-white/10">
            <Trash2 className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold">Arquivar grupo</p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium">
            O grupo ficará marcado como arquivado.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12 bg-zinc-800 text-white hover:bg-zinc-700" onClick={() => setShowDangerAlert(null)}>
              Cancelar
            </Button>
            <Button className="h-12 bg-white hover:bg-zinc-200 text-black font-bold" onClick={doArchive}>
              Arquivar
            </Button>
          </div>
        </div>
      </Modal>

      <Modal isOpen={showDangerAlert === 'delete'} onClose={() => setShowDangerAlert(null)} title="DELETAR GRUPO">
        <div className="space-y-4 pt-2">
          <div className="flex items-center gap-3 text-red-500 bg-red-500/10 p-3 rounded-xl border border-red-500/20">
            <Trash2 className="w-6 h-6 shrink-0" />
            <p className="text-xs font-bold">Irreversível</p>
          </div>

          <p className="text-sm text-muted-foreground leading-relaxed font-medium">
            Isso apaga o documento do grupo no Firestore. Não tem como desfazer.
          </p>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12 bg-zinc-800 text-white hover:bg-zinc-700" onClick={() => setShowDangerAlert(null)}>
              Cancelar
            </Button>
            <Button className="h-12 bg-red-600 hover:bg-red-500 text-white font-bold" onClick={doDelete}>
              Deletar
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}

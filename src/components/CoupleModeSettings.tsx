// src/components/CoupleModeSettings.tsx
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { ChevronLeft, LogOut, Trash2, Heart, Info } from 'lucide-react';
import { Modal } from '@/components/ui/modal';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

// OBRIGATÓRIO: export default
export default function CoupleModeSettings() {
  const navigate = useNavigate();
  const { user } = useFinanceStore();

  const {
    activeGroupId,
    groupData,
    myRole,
    leaveGroup,
    archiveOrDeleteGroup,
    updateMyProfile
  } = useCoupleStore();

  const [income, setIncome] = useState(String(user.salary || 0));

  // Modal de sair
  const [isLeaveOpen, setIsLeaveOpen] = useState(false);
  const [convertOnLeave, setConvertOnLeave] = useState(true);
  const [isLeaving, setIsLeaving] = useState(false);

  // Modal de excluir
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    setIncome(String(user.salary || 0));
  }, [user.salary]);

  const partner = useMemo(() => {
    if (!groupData) return null;
    if (myRole === 'owner') return groupData.guest;
    if (myRole === 'guest') return groupData.owner;
    return null;
  }, [groupData, myRole]);

  const partnerName = partner?.name?.split(' ')?.[0] || 'Parceiro';
  const hasPartner = !!partner?.uid;

  if (!activeGroupId || !groupData) {
    return <div className="p-6">Você não está em um grupo.</div>;
  }

  const handleSaveProfile = async () => {
    await updateMyProfile({
      name: user.name,
      salary: Number(income || 0),
      avatarIcon: user.avatarIcon
    });
  };

  const handleConfirmLeave = async () => {
    setIsLeaving(true);
    try {
      await leaveGroup({ convertDebtsToPersonal: convertOnLeave });
      navigate('/');
    } finally {
      setIsLeaving(false);
      setIsLeaveOpen(false);
    }
  };

  const handleConfirmDelete = async () => {
    setIsDeleting(true);
    try {
      await archiveOrDeleteGroup(false);
      navigate('/');
    } finally {
      setIsDeleting(false);
      setIsDeleteOpen(false);
    }
  };

  return (
    <div className="p-4 space-y-6 animate-fade-in pb-24">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-white/10">
          <ChevronLeft className="w-6 h-6" />
        </button>
        <div>
          <h1 className="text-xl font-black">Configurações do Casal</h1>
          <p className="text-[10px] font-bold text-muted-foreground uppercase">
            Grupo: <span className="text-foreground">{activeGroupId}</span> • Papel:{' '}
            <span className="text-foreground">{myRole || '—'}</span>
          </p>
        </div>
      </div>

      {/* Status do grupo */}
      <div
        className={cn(
          'glass-card p-4 rounded-2xl border',
          hasPartner ? 'border-pink-500/20 bg-pink-500/5' : 'border-amber-500/20 bg-amber-500/5'
        )}
      >
        <div className="flex items-start gap-3">
          <div
            className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center',
              hasPartner ? 'bg-pink-500/10 text-pink-500' : 'bg-amber-500/10 text-amber-500'
            )}
          >
            {hasPartner ? <Heart className="w-5 h-5" /> : <Info className="w-5 h-5" />}
          </div>
          <div className="flex-1">
            <p className="text-sm font-black">
              {hasPartner ? `Conectado com ${partnerName}` : 'Aguardando parceiro conectar'}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
              {hasPartner
                ? 'Agora tudo que for marcado como “Casal” deve sincronizar no grupo (vamos ajustar a ponte na store).'
                : 'Você está no grupo, mas ainda não tem um parceiro conectado. Você pode compartilhar o código na tela do casal.'}
            </p>
          </div>
        </div>
      </div>

      {/* Perfil */}
      <div className="glass-card p-4 space-y-4">
        <h3 className="font-bold text-sm uppercase text-muted-foreground">Seu Perfil no Grupo</h3>

        <div className="space-y-1">
          <label className="text-xs text-muted-foreground">Sua Renda (para cálculos)</label>
          <input
            type="number"
            value={income}
            onChange={(e) => setIncome(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-lg p-2 mt-1 outline-none focus:border-primary/50"
          />
          <p className="text-[10px] text-muted-foreground mt-1">
            Isso atualiza o seu perfil no Firestore do grupo.
          </p>
        </div>

        <Button onClick={handleSaveProfile} className="w-full h-11 font-black uppercase">
          Atualizar Perfil
        </Button>
      </div>

      {/* Zona de perigo */}
      <div className="glass-card p-4 space-y-4 border-l-4 border-destructive">
        <h3 className="font-bold text-sm uppercase text-destructive">Zona de Perigo</h3>

        <Button
          variant="outline"
          onClick={() => setIsLeaveOpen(true)}
          className="w-full h-12 font-black uppercase border-destructive/40 text-destructive hover:bg-destructive/10"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sair do Grupo
        </Button>

        {myRole === 'owner' && (
          <Button
            variant="outline"
            onClick={() => setIsDeleteOpen(true)}
            className="w-full h-12 font-black uppercase border-destructive/40 text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Excluir Grupo
          </Button>
        )}
      </div>

      {/* MODAL: SAIR */}
      <Modal isOpen={isLeaveOpen} onClose={() => setIsLeaveOpen(false)} title="Sair do Modo Casal">
        <div className="space-y-4 py-2">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
            <p className="text-sm font-black text-amber-400 uppercase">Atenção</p>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Ao sair do modo casal, você vai parar de sincronizar dívidas/metas com este grupo.
            </p>
          </div>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-white/10 bg-white/5 cursor-pointer">
            <input
              type="checkbox"
              checked={convertOnLeave}
              onChange={(e) => setConvertOnLeave(e.target.checked)}
              className="mt-1"
            />
            <div>
              <p className="text-xs font-black uppercase">Converter dados do casal para pessoais</p>
              <p className="text-[10px] text-muted-foreground mt-1 leading-relaxed">
                Dívidas e metas do casal serão copiadas para a sua conta como pessoais (valor total atual).
                <br />
                <span className="text-amber-400 font-bold">
                  (a lógica completa dessa cópia nós vamos fechar na store já já)
                </span>
              </p>
            </div>
          </label>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12" onClick={() => setIsLeaveOpen(false)} disabled={isLeaving}>
              Cancelar
            </Button>
            <Button
              className="h-12 bg-destructive text-destructive-foreground font-black uppercase"
              onClick={handleConfirmLeave}
              disabled={isLeaving}
            >
              {isLeaving ? 'Saindo...' : 'Confirmar Saída'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* MODAL: EXCLUIR */}
      <Modal isOpen={isDeleteOpen} onClose={() => setIsDeleteOpen(false)} title="Excluir Grupo">
        <div className="space-y-4 py-2">
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/20">
            <p className="text-sm font-black text-destructive uppercase">Irreversível</p>
            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
              Excluir o grupo apaga os dados do casal no Firestore. Essa ação não tem volta.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-2">
            <Button variant="ghost" className="h-12" onClick={() => setIsDeleteOpen(false)} disabled={isDeleting}>
              Cancelar
            </Button>
            <Button
              className="h-12 bg-destructive text-destructive-foreground font-black uppercase"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? 'Excluindo...' : 'Excluir Mesmo'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

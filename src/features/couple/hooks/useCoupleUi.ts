// src/features/couple/hooks/useCoupleUi.ts
import { useMemo } from 'react';
import { auth } from '@/core/services/firebase';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useCoupleStore } from '../store/useCoupleStore';

export function useCoupleUi() {
  const finance = useFinanceStore();
  const couple = useCoupleStore();

  const myUid = auth.currentUser?.uid ?? finance.user?.id ?? null;

  const myProfile = useMemo(() => {
    if (!couple.groupData || !couple.myRole) return null;
    return couple.myRole === 'owner' ? couple.groupData.owner : couple.groupData.guest;
  }, [couple.groupData, couple.myRole]);

  const partnerProfile = useMemo(() => {
    if (!couple.groupData || !couple.myRole) return null;
    return couple.myRole === 'owner' ? couple.groupData.guest : couple.groupData.owner;
  }, [couple.groupData, couple.myRole]);

  const partnerName = useMemo(() => {
    return (
      partnerProfile?.name ||
      (couple.coupleMode === 'offline' ? 'Parceiro (Offline)' : 'Aguardando...')
    );
  }, [partnerProfile?.name, couple.coupleMode]);

  const avatars = useMemo(() => {
    const myAvatarSrc = myProfile?.avatarIcon || myProfile?.photoUrl || '';
    const partnerAvatarSrc = partnerProfile?.avatarIcon || partnerProfile?.photoUrl || '';
    return { myAvatarSrc, partnerAvatarSrc };
  }, [myProfile, partnerProfile]);

  const canPickGuest = useMemo(() => {
    return couple.coupleMode === 'offline' ? true : Boolean(couple.groupData?.guest);
  }, [couple.coupleMode, couple.groupData?.guest]);

  const summary = useMemo(() => {
    if (!couple.groupData || !myUid) return { me: 0, partner: 0, balance: 0 };

    const confirmed = (couple.groupData.settlements || []).filter((s: any) => s.status === 'confirmed');

    const myTotal = confirmed
      .filter((s: any) => s.paidBy === myUid || s.from === myUid)
      .reduce((acc: number, s: any) => acc + Number(s.amount), 0);

    const partnerTotal = confirmed
      .filter((s: any) => s.paidBy !== myUid && s.from !== myUid)
      .reduce((acc: number, s: any) => acc + Number(s.amount), 0);

    const balance = (myTotal - partnerTotal) / 2;
    return { me: myTotal, partner: partnerTotal, balance };
  }, [couple.groupData, myUid]);

  return {
    finance,
    couple,
    myUid,
    myProfile,
    partnerProfile,
    partnerName,
    avatars,
    canPickGuest,
    summary
  };
}

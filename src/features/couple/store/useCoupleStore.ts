// src/features/couple/store/useCoupleStore.ts
// ============================================================================
// STORE CASAL ELITE V32.1 — FULL CODE: NUDGE DEDUPE + MATH ENGINE + HYBRID PAYMENTS
// FOCO: TRANSAÇÕES SEGURAS, BALANÇO PROPORCIONAL CORRETO E TYPESCRIPT BLINDADO
// ============================================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import {
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  arrayUnion,
  getDoc,
  runTransaction,
  deleteDoc
} from 'firebase/firestore';
import { Preferences } from '@capacitor/preferences';
import { LocalNotifications } from '@capacitor/local-notifications';

import { db, auth } from '@/core/services/firebase';
import type {
  CoupleGroup,
  CoupleProfile,
  CoupleRole,
  CoupleTransaction,
  CoupleGoal,
  CoupleDebt,
  Settlement,
  MemberPayment,
  CoupleCredit
} from '../types';

// -------------------------
// Storage (Capacitor)
// -------------------------
const capacitorStorage = {
  getItem: async (name: string) => {
    const { value } = await Preferences.get({ key: name });
    return value ?? null;
  },
  setItem: async (name: string, value: any) => {
    await Preferences.set({
      key: name,
      value: typeof value === 'string' ? value : JSON.stringify(value)
    });
  },
  removeItem: async (name: string) => {
    await Preferences.remove({ key: name });
  }
};

const nowIso = () => new Date().toISOString();

const generateId = (prefix = '') => {
  try {
    const anyGlobal: any = globalThis as any;
    if (anyGlobal?.crypto?.randomUUID) {
      return `${prefix}${anyGlobal.crypto.randomUUID()}`;
    }
  } catch (e) {
    /* no-op */
  }
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}${Date.now()}_${rand}`;
};

// Gera um código de convite de 6 caracteres
const generateInviteCode = () =>
  Math.random().toString(36).substring(2, 8).toUpperCase();

const roleFromGroup = (g: CoupleGroup, uid: string): CoupleRole | null => {
  if (g.owner?.uid === uid) return 'owner';
  if (g.guest?.uid === uid) return 'guest';
  return null;
};

const sanitizeGroupData = (data: any): CoupleGroup => {
  if (!data) return data;
  const ensureArray = (item: any) => {
    if (Array.isArray(item)) return item;
    if (item && typeof item === 'object') return Object.values(item);
    return [];
  };
  return {
    ...data,
    goals: ensureArray(data.goals),
    debts: ensureArray(data.debts),
    transactions: ensureArray(data.transactions),
    settlements: ensureArray(data.settlements),
    credits: ensureArray(data.credits)
  };
};

const cleanUndefinedDeep = (value: any): any => {
  if (value === undefined) return undefined;
  if (Array.isArray(value)) {
    return value.map((v) => cleanUndefinedDeep(v)).filter((v) => v !== undefined);
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, any> = {};
    Object.keys(value).forEach((k) => {
      const v = cleanUndefinedDeep((value as any)[k]);
      if (v !== undefined) out[k] = v;
    });
    return out;
  }
  return value;
};

type CoupleMode = 'online' | 'offline';
type PayDebtMeta = {
  kind: 'share' | 'full' | 'installment';
  note?: string;
  force?: boolean;
  payerUid?: string;
};
type LeaveOrKickOptions = { convertDebtsToPersonal?: boolean };

interface CoupleStore {
  activeGroupId: string | null;
  groupData: CoupleGroup | null;
  myRole: CoupleRole | null;
  computedBalance: number; 
  isLoading: boolean;
  pendingSettlements: Settlement[];
  coupleMode: CoupleMode;
  setCoupleMode: (mode: CoupleMode) => void;
  createGroup: (user: any) => Promise<string>;
  joinGroup: (code: string, user: any) => Promise<boolean>;
  leaveGroup: (options?: LeaveOrKickOptions) => Promise<void>;
  listenToGroup: () => () => void;
  refreshMemberProfiles: () => Promise<void>;
  addTransaction: (transaction: Omit<CoupleTransaction, 'paidBy' | 'createdAt' | 'id'> & { id?: string }) => Promise<void>;
  updateMyProfile: (user: any) => Promise<void>;
  addDebt: (debt: CoupleDebt) => Promise<boolean>;
  removeDebt: (debtId: string) => Promise<boolean>;
  updateDebt: (debtId: string, data: Partial<CoupleDebt>) => Promise<boolean>;
  payDebt: (debtId: string, amount: number, paidByUidOrMeta?: string | PayDebtMeta) => Promise<{ creditGenerated?: number; success: boolean }>;
  unpayDebt: (debtId: string, paymentId: string) => Promise<boolean>;
  addSettlement: (settlement: Settlement) => Promise<boolean>;
  confirmSettlement: (settlementId: string) => Promise<boolean>;
  addGoal: (goal: CoupleGoal) => Promise<void>;
  updateGoal: (goalId: string, data: Partial<CoupleGoal>) => Promise<boolean>;
  syncGoals: (goals: CoupleGoal[]) => Promise<boolean>;
  addGoalContribution: (goalId: string, amount: number, contributorRole?: 'owner' | 'guest', contributorUidOverride?: string) => Promise<void>;
  kickGuest: (options?: LeaveOrKickOptions) => Promise<boolean>;
  transferOwnership: (toUid: string) => Promise<boolean>;
  archiveOrDeleteGroup: (archive: boolean) => Promise<boolean>;
}

const OFFLINE_GUEST_UID = 'offline-guest';
const OFFLINE_GUEST_PROFILE: CoupleProfile = {
  uid: OFFLINE_GUEST_UID,
  name: 'Parceiro (Offline)',
  email: '',
  photoUrl: null,
  avatarIcon: '',
  salary: 0,
  income: 0,
  lastActiveAt: nowIso(),
  deviceIds: []
};

const toNum = (v: any) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const debtTotal = (d: any) => toNum(d?.amount ?? d?.totalValue ?? d?.total ?? d?.value ?? 0);

const sumPaidAll = (debt: any) => {
  if (typeof debt?.paidAmount === 'number') return toNum(debt.paidAmount);
  if (Array.isArray(debt?.payments)) {
    return debt.payments.reduce((acc: number, p: any) => acc + toNum(p?.amount ?? 0), 0);
  }
  return 0;
};

const computeDebtStatus = (paid: number, total: number): 'pending' | 'partial' | 'paid' => {
  if (paid <= 0.01) return 'pending';
  if (total > 0 && paid >= total - 0.01) return 'paid';
  return 'partial';
};

export const useCoupleStore = create<CoupleStore>()(
  persist(
    (set, get) => ({
      activeGroupId: null,
      groupData: null,
      myRole: null,
      computedBalance: 0,
      isLoading: false,
      pendingSettlements: [],
      coupleMode: 'online',
      setCoupleMode: (mode) => set({ coupleMode: mode }),

      createGroup: async (user) => {
        set({ isLoading: true });
        try {
          const myUid = auth.currentUser?.uid;
          if (!myUid) throw new Error('Usuário não autenticado');
          const createdAt = nowIso();

          const maxAttempts = 5;
          let attempt = 0;
          let finalCode: string | null = null;
          let finalGroup: CoupleGroup | null = null;

          while (attempt < maxAttempts) {
            const code = generateInviteCode();
            const groupRef = doc(db, 'couple_groups_v2', code);
            try {
              await runTransaction(db, async (tx) => {
                const snap = await tx.get(groupRef);
                if (snap.exists()) {
                  throw new Error('CODE_COLLISION');
                }
                const candidate: CoupleGroup = {
                  id: code,
                  createdAt,
                  owner: {
                    uid: myUid,
                    name: user?.name || 'Usuário',
                    email: user?.email || '',
                    photoUrl: user?.photoUrl || null,
                    salary: Number(user?.salary || 0),
                    income: Number(user?.salary || 0),
                    avatarIcon: user?.avatarImage || user?.avatarIcon || '',
                    lastActiveAt: createdAt
                  },
                  guest: null,
                  transactions: [],
                  goals: [],
                  debts: [],
                  settlements: [],
                  credits: [],
                  lastActivity: { action: 'Grupo Criado', authorId: myUid, timestamp: createdAt },
                  meta: { version: 2 }
                };
                tx.set(groupRef, cleanUndefinedDeep(candidate));
                finalGroup = candidate;
              });
              finalCode = code;
              break;
            } catch (err: any) {
              if (err?.message === 'CODE_COLLISION') {
                attempt += 1;
                continue;
              }
              throw err;
            }
          }

          if (!finalCode || !finalGroup) {
            throw new Error('Não foi possível gerar um código único. Tente novamente.');
          }

          set({ activeGroupId: finalCode, myRole: 'owner', groupData: finalGroup, pendingSettlements: [], computedBalance: 0 });
          return finalCode;
        } catch (error) {
          console.error('createGroup error:', error);
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      joinGroup: async (code, user) => {
        set({ isLoading: true });
        try {
          const groupRef = doc(db, 'couple_groups_v2', code);
          const myUid = auth.currentUser?.uid;
          if (!myUid) throw new Error('Auth missing');
          await runTransaction(db, async (tx) => {
            const snap = await tx.get(groupRef);
            if (!snap.exists()) throw new Error('Grupo não encontrado');
            const g = snap.data() as CoupleGroup;
            if (g.owner?.uid === myUid || g.guest?.uid === myUid) return;
            if (!g.guest || !g.guest.uid) {
              const createdAt = nowIso();
              const newGuest: CoupleProfile = {
                uid: myUid,
                name: user?.name || 'Parceiro',
                email: user?.email || '',
                photoUrl: user?.photoUrl || null,
                salary: Number(user?.salary || 0),
                income: Number(user?.salary || 0),
                avatarIcon: user?.avatarImage || user?.avatarIcon || '',
                lastActiveAt: createdAt,
                deviceIds: [myUid]
              };
              tx.update(groupRef, cleanUndefinedDeep({ guest: newGuest, lastActivity: { action: 'Parceiro Entrou', authorId: myUid, timestamp: createdAt } }));
              return;
            }
            throw new Error('Este grupo já está cheio.');
          });
          const finalSnap = await getDoc(groupRef);
          if (!finalSnap.exists()) return false;
          const finalData = sanitizeGroupData(finalSnap.data() as CoupleGroup);
          const myUidAfter = auth.currentUser?.uid;
          let role: CoupleRole | null = null;
          if (myUidAfter && finalData.owner?.uid === myUidAfter) role = 'owner';
          else if (myUidAfter && finalData.guest?.uid === myUidAfter) role = 'guest';
          if (!role) return false;
          set({
            activeGroupId: code,
            myRole: role,
            groupData: finalData,
            pendingSettlements: (finalData.settlements || []).filter((s) => s.status === 'pending' && s.paidBy !== myUidAfter)
          });
          get().refreshMemberProfiles(); 
          return true;
        } catch (error) {
          console.error('joinGroup error:', error);
          return false;
        } finally {
          set({ isLoading: false });
        }
      },

      leaveGroup: async (options = { convertDebtsToPersonal: false }) => {
        set({ isLoading: true });
        try {
          const { activeGroupId, myRole, groupData } = get();
          const myUid = auth.currentUser?.uid;
          if (!activeGroupId || !myRole || !groupData || !myUid) return;
          const groupRef = doc(db, 'couple_groups_v2', activeGroupId);
          const timestamp = nowIso();

          if (myRole === 'owner') {
            if (groupData.guest && groupData.guest.uid) {
              await updateDoc(groupRef, cleanUndefinedDeep({ owner: groupData.guest, guest: null, lastActivity: { action: 'Owner Saiu — Transferido', authorId: myUid, timestamp } }));
            } else {
              await updateDoc(groupRef, cleanUndefinedDeep({ archived: true, lastActivity: { action: 'Owner Saiu — Arquivado', authorId: myUid, timestamp } }));
            }
          } else {
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(groupRef);
              if (!snap.exists()) return;
              const g = sanitizeGroupData(snap.data() as CoupleGroup);
              const updates: any = { guest: null, lastActivity: { action: 'Guest Saiu', authorId: myUid, timestamp } };
              if (options.convertDebtsToPersonal && g.debts) {
                updates.debts = g.debts.map((d) => ((d as any).isShared ? { ...d, isShared: false, name: `${(d as any).name} (Ex-Casal)` } : d));
              }
              tx.update(groupRef, cleanUndefinedDeep(updates));
            });
          }

          try {
            const { useFinanceStore } = await import('@/core/store/useFinanceStore');
            const financeStore = useFinanceStore.getState();
            const cleanDebts = financeStore.debts.filter((d) => !d.isShared);
            const cleanGoals = financeStore.savingsGoals.filter((g) => !g.isShared);
            useFinanceStore.setState({ debts: cleanDebts, savingsGoals: cleanGoals });
          } catch (e) {
            console.error('Falha ao limpar a memória local do app', e);
          }

          set({ activeGroupId: null, groupData: null, myRole: null, pendingSettlements: [], computedBalance: 0 });
        } catch (e) {
          console.error('leaveGroup error:', e);
        } finally {
          set({ isLoading: false });
        }
      },

      listenToGroup: () => {
        const { activeGroupId } = get();
        if (!activeGroupId) return () => {};

        const unsub = onSnapshot(
          doc(db, 'couple_groups_v2', activeGroupId),
          async (snap) => {
            if (!snap.exists()) {
              set({ activeGroupId: null, groupData: null, myRole: null, pendingSettlements: [], computedBalance: 0 });
              return;
            }
            const rawData = snap.data();
            const data = sanitizeGroupData(rawData as CoupleGroup);
            const myUid = auth.currentUser?.uid;
            let role: CoupleRole | null = null;
            if (myUid && data.owner?.uid === myUid) role = 'owner';
            else if (myUid && data.guest?.uid === myUid) role = 'guest';

            // --- 🕵️ NUDGE DETECTOR COM DEDUPE PERSISTIDO ---
            const lastAct = data.lastActivity;
            if (lastAct && lastAct.authorId !== myUid && lastAct.action?.startsWith('NUDGE:')) {
              try {
                const seenKey = `last_nudge_seen_${activeGroupId}`;
                const { value: lastSeenTimestamp } = await Preferences.get({ key: seenKey });
                const actTime = new Date(lastAct.timestamp).getTime();
                const nowTime = Date.now();
                const isRecent = nowTime - actTime < 15000;
                const isNewNudge = lastSeenTimestamp !== lastAct.timestamp;

                if (isRecent && isNewNudge) {
                  // ✅ FIX 1: Forçando timestamp para string
                  await Preferences.set({ key: seenKey, value: String(lastAct.timestamp) });
                  const debtName = lastAct.action.replace('NUDGE:', '').trim();
                  try {
                    await LocalNotifications.schedule({
                      notifications: [
                        {
                          id: Math.floor(Date.now() % 100000) + 1,
                          title: 'Cutucada Financeira! 🔔',
                          body: `Seu parceiro(a) lembrou você de pagar: ${debtName || 'uma pendência'}`,
                          sound: 'beep.wav',
                          smallIcon: 'ic_stat_icon'
                        }
                      ]
                    });
                  } catch (notifErr) {
                    console.error('Falha ao agendar notificação de cutucada:', notifErr);
                  }
                }
              } catch (prefErr) {
                console.error('Falha ao checar dedupe de cutucada:', prefErr);
              }
            }

            // --- 🧮 MOTOR MATEMÁTICO REAL DO BALANÇO (INJETADO) ---
            let myContribution = 0;
            let partnerContribution = 0;
            const partnerUid = role === 'owner' ? data.guest?.uid : data.owner?.uid;

            data.debts.forEach((debt: any) => {
              const total = debtTotal(debt);
              if (debt.isShared === false) return;

              let myShare = total / 2;
              let pShare = total / 2;

              if (debt.divisionType === 'proportional') {
                const mySal = role === 'owner' ? (data.owner?.salary || 0) : (data.guest?.salary || 0);
                const pSal = role === 'owner' ? (data.guest?.salary || 0) : (data.owner?.salary || 0);
                const sum = mySal + pSal;
                if (sum > 0) {
                  myShare = total * (mySal / sum);
                  pShare = total * (pSal / sum);
                }
              } else if (debt.divisionType === 'fixed') {
                const myPct = role === 'owner' ? Number(debt.fixedPercentage || 50) : 100 - Number(debt.fixedPercentage || 50);
                myShare = total * (myPct / 100);
                pShare = total - myShare;
              }

              const pArr = Array.isArray(debt.payments) ? debt.payments : Object.values(debt.payments || {});
              const myPaid = pArr.filter((p: any) => p.memberUid === myUid).reduce((acc: number, p: any) => acc + toNum(p.amount), 0);
              const pPaid = pArr.filter((p: any) => p.memberUid === partnerUid).reduce((acc: number, p: any) => acc + toNum(p.amount), 0);

              myContribution += (myPaid - myShare);
              partnerContribution += (pPaid - pShare);
            });

            (data.settlements || []).filter(s => s.status === 'confirmed').forEach(s => {
              if (s.paidBy === myUid) {
                myContribution += s.amount;
                partnerContribution -= s.amount;
              } else if (s.paidBy === partnerUid) {
                partnerContribution += s.amount;
                myContribution -= s.amount;
              }
            });

            set({
              groupData: data,
              myRole: role,
              computedBalance: myContribution,
              pendingSettlements: (data.settlements || []).filter((s) => s.status === 'pending' && s.paidBy !== myUid)
            });

            if (get().refreshMemberProfiles) {
              get().refreshMemberProfiles();
            }

            try {
              const { useFinanceStore } = await import('@/core/store/useFinanceStore');
              const financeStore = useFinanceStore.getState();
              if (financeStore.syncCoupleData) {
                financeStore.syncCoupleData(data);
              }
            } catch (e) {
              console.error('Erro na ponte com FinanceStore', e);
            }
          },
          (error) => {
            console.error('listenToGroup snapshot error:', error);
          }
        );

        return () => unsub();
      },

      refreshMemberProfiles: async () => {
        const { activeGroupId, groupData } = get();
        if (!activeGroupId || !groupData) return;
        try {
          const ownerUid = groupData.owner?.uid;
          const guestUid = groupData.guest?.uid;
          const updates: any = {};

          if (ownerUid) {
            const uSnap = await getDoc(doc(db, 'users', ownerUid));
            if (uSnap.exists()) {
              const u = uSnap.data();
              if (u.photoURL !== groupData.owner?.photoUrl || u.avatarIcon !== groupData.owner?.avatarIcon) {
                updates.owner = { ...groupData.owner, photoUrl: u.photoURL || null, avatarIcon: u.avatarIcon || '' };
              }
            }
          }
          if (guestUid) {
            const gSnap = await getDoc(doc(db, 'users', guestUid));
            if (gSnap.exists()) {
              const g = gSnap.data();
              if (g.photoURL !== groupData.guest?.photoUrl || g.avatarIcon !== groupData.guest?.avatarIcon) {
                updates.guest = { ...groupData.guest, photoUrl: g.photoURL || null, avatarIcon: g.avatarIcon || '' };
              }
            }
          }
          if (Object.keys(updates).length > 0) {
            await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep(updates));
          }
        } catch (e) {
          console.error('Profile sync failed', e);
        }
      },

      addTransaction: async (txData) => {
        const { activeGroupId } = get();
        if (!activeGroupId) return;
        const myUid = auth.currentUser?.uid || 'unknown';
        const timestamp = nowIso();
        const newTx: CoupleTransaction = { ...(txData as any), paidBy: myUid, createdAt: timestamp, id: txData.id || generateId('tx_') };
        try {
          await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep({ transactions: arrayUnion(newTx), lastActivity: { action: 'Nova Transação', authorId: myUid, timestamp } }));
        } catch (e) {
          console.error('addTransaction error:', e);
          throw e;
        }
      },

      updateMyProfile: async (user) => {
        const { activeGroupId, myRole } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myRole || !myUid) return;
        const field = myRole === 'owner' ? 'owner' : 'guest';
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) return;
            const currentData = snap.data() as any;
            const updatedProfile = cleanUndefinedDeep({
              ...currentData[field],
              name: user?.name || currentData[field]?.name,
              photoUrl: user?.photoURL || user?.photoUrl || currentData[field]?.photoUrl,
              salary: Number(user?.salary || 0),
              income: Number(user?.salary || 0),
              avatarIcon: user?.avatarIcon || user?.avatarImage || currentData[field]?.avatarIcon,
              lastActiveAt: nowIso()
            });
            tx.update(ref, cleanUndefinedDeep({ [field]: updatedProfile, lastActivity: { action: 'Perfil Atualizado', authorId: myUid, timestamp: nowIso() } }));
          });
        } catch (e) {
          console.error('updateMyProfile error:', e);
        }
      },

      addDebt: async (debt) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          const timestamp = nowIso();
          
          const total = debtTotal(debt);
          let u1Share = total / 2;
          let u2Share = total / 2;
          const oSal = get().groupData?.owner?.salary || 0;
          const gSal = get().groupData?.guest?.salary || 0;
          
          if ((debt as any).divisionType === 'proportional' && (oSal + gSal) > 0) {
            u1Share = total * (oSal / (oSal + gSal));
            u2Share = total * (gSal / (oSal + gSal));
          } else if ((debt as any).divisionType === 'fixed') {
            const pct = Number((debt as any).fixedPercentage || 50);
            u1Share = total * (pct / 100);
            u2Share = total - u1Share;
          }

          const normalized: CoupleDebt = cleanUndefinedDeep({
            ...(debt as any),
            isShared: true,
            groupId: activeGroupId,
            payments: [],
            paidAmount: 0,
            shares: { u1Share, u2Share }, 
            paidSummary: { user1: 0, user2: 0 }, 
            createdAt: timestamp,
            updatedAt: timestamp
          });

          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const current = Array.isArray(g.debts) ? g.debts : [];
            const idx = current.findIndex((d) => (d as any)?.id === (normalized as any).id);
            const nextDebts = idx >= 0 ? current.map((d, i) => (i === idx ? { ...d, ...(normalized as any) } : d)) : [...current, normalized];
            tx.update(ref, cleanUndefinedDeep({ debts: nextDebts, lastActivity: { action: 'Nova Dívida Casal', authorId: myUid, timestamp } }));
          });
          return true;
        } catch (e) {
          console.error('addDebt error:', e);
          return false;
        }
      },

      updateDebt: async (debtId, data) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const debts = g.debts || [];
            if (!debts.some((d: any) => d.id === debtId)) throw new Error('Dívida não encontrada');
            const updatedDebts = debts.map((d: any) => (d.id === debtId ? { ...d, ...data, updatedAt: nowIso() } : d));
            tx.update(ref, cleanUndefinedDeep({ debts: updatedDebts, lastActivity: { action: 'Dívida Atualizada', authorId: myUid, timestamp: nowIso() } }));
          });
          return true;
        } catch (e) {
          console.error('updateDebt error:', e);
          return false;
        }
      },

      removeDebt: async (debtId) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const newDebts = (g.debts || []).filter((d: any) => d.id !== debtId);
            tx.update(ref, cleanUndefinedDeep({ debts: newDebts, lastActivity: { action: 'Dívida Removida', authorId: myUid, timestamp: nowIso() } }));
          });
          return true;
        } catch (e) {
          console.error('removeDebt error:', e);
          return false;
        }
      },

      payDebt: async (debtId, amount, paidByUidOrMeta) => {
        const { activeGroupId, coupleMode } = get();
        const meta: PayDebtMeta | undefined = typeof paidByUidOrMeta === 'object' ? (paidByUidOrMeta as PayDebtMeta) : undefined;
        const legacyUid = typeof paidByUidOrMeta === 'string' ? paidByUidOrMeta : undefined;
        const callerUid = meta?.payerUid || legacyUid || auth.currentUser?.uid;
        if (!activeGroupId || !callerUid) return { creditGenerated: 0, success: false };

        let creditGenerated = 0;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const role = roleFromGroup(g, callerUid) || (coupleMode === 'offline' ? 'owner' : null);
            if (!role) throw new Error('Usuário não pertence ao grupo');

            const debts = g.debts || [];
            const debt = debts.find((d) => (d as any).id === debtId);
            if (!debt) throw new Error('Dívida não encontrada');

            const total = debtTotal(debt);
            const paidAll = sumPaidAll(debt);
            const remainingTotal = Math.max(0, total - paidAll);

            let applied = Number(amount.toFixed(2));
            if (applied > remainingTotal) {
              creditGenerated = Number((applied - remainingTotal).toFixed(2));
              applied = remainingTotal;
            }

            const timestamp = nowIso();
            const payment: MemberPayment = cleanUndefinedDeep({
              id: generateId('pay_'),
              memberUid: callerUid,
              role,
              amount: applied,
              createdAt: timestamp,
              referenceId: debtId,
              note: meta?.note || 'Pagamento',
              generatesCredit: creditGenerated > 0
            } as any);

            const mapKey = role === 'owner' ? 'user1' : 'user2';
            const currentSummary = (debt as any).paidSummary || { user1: 0, user2: 0 };
            const newSummary = { ...currentSummary, [mapKey]: currentSummary[mapKey] + applied };

            const newPaidTotal = Number(((debt.paidAmount || 0) + applied).toFixed(2));
            const newStatus = computeDebtStatus(newPaidTotal, total);

            const updatedDebt: CoupleDebt = {
              ...(debt as any),
              payments: [...(((debt as any).payments || []) as any[]), payment],
              paidAmount: newPaidTotal,
              paidSummary: newSummary, 
              status: newStatus,
              updatedAt: timestamp
            } as any;

            const updatedDebts = debts.map((d) => ((d as any).id === debtId ? updatedDebt : d));
            const updates: any = { debts: updatedDebts, lastActivity: { action: `Pagamento: ${(debt as any).name}`, authorId: callerUid, timestamp } };

            if (creditGenerated > 0) {
              const partnerUid = role === 'owner' ? g.guest?.uid : g.owner?.uid;
              const creditSettlement: Settlement = cleanUndefinedDeep({
                id: generateId('sett_'),
                amount: creditGenerated,
                paidBy: callerUid,
                from: callerUid,
                to: partnerUid || null,
                description: `Saldo remanescente de ${(debt as any).name}`,
                status: 'pending',
                createdAt: timestamp
              } as any);
              updates.settlements = [...(g.settlements || []), creditSettlement];
            }

            tx.update(ref, cleanUndefinedDeep(updates));
          });
          return { creditGenerated, success: true };
        } catch (e) {
          console.error('payDebt error:', e);
          return { creditGenerated: 0, success: false };
        }
      },

      unpayDebt: async (debtId, paymentId) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId) return false;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) return;
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const debt = g.debts.find((d: any) => d.id === debtId);
            if (!debt) return;
            const payment = (debt as any).payments?.find((p: any) => p.id === paymentId);
            if (!payment) return;
            
            const total = debtTotal(debt);
            const updatedDebts = g.debts.map((d: any) => {
              if (d.id !== debtId) return d;
              const newPaid = Number(Math.max(0, (d.paidAmount || 0) - payment.amount).toFixed(2));
              
              const isOwner = payment.role === 'owner';
              const mapKey = isOwner ? 'user1' : 'user2';
              const currentSummary = d.paidSummary || { user1: 0, user2: 0 };
              const newSummary = { ...currentSummary, [mapKey]: Math.max(0, currentSummary[mapKey] - payment.amount) };

              return {
                ...d,
                payments: d.payments.filter((p: any) => p.id !== paymentId),
                paidAmount: newPaid,
                paidSummary: newSummary, 
                status: computeDebtStatus(newPaid, total),
                updatedAt: nowIso()
              };
            });
            tx.update(ref, cleanUndefinedDeep({ debts: updatedDebts, lastActivity: { action: 'Pagamento Removido', authorId: myUid, timestamp: nowIso() } }));
          });
          return true;
        } catch (e) {
          console.error('unpayDebt error:', e);
          return false;
        }
      },

      addSettlement: async (settlement) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          const payload: Settlement = cleanUndefinedDeep({ ...(settlement as any), id: (settlement as any).id || generateId('sett_'), createdAt: nowIso(), status: (settlement as any).status || 'pending' });
          await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep({ settlements: arrayUnion(payload), lastActivity: { action: 'Novo Acerto', authorId: myUid, timestamp: nowIso() } }));
          return true;
        } catch (e) {
          console.error('addSettlement error:', e);
          return false;
        }
      },

      confirmSettlement: async (settlementId) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const updated = (g.settlements || []).map((s: any) => (s.id === settlementId ? { ...s, status: 'confirmed', updatedAt: nowIso() } : s));
            tx.update(ref, cleanUndefinedDeep({ settlements: updated, lastActivity: { action: 'Acerto Confirmado', authorId: myUid, timestamp: nowIso() } }));
          });
          return true;
        } catch (e) {
          console.error('confirmSettlement error:', e);
          return false;
        }
      },

      addGoal: async (goal) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return;
        try {
          const sharedGoal = { ...goal, isShared: true, groupId: activeGroupId };
          await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep({ goals: arrayUnion(sharedGoal), lastActivity: { action: `Nova Meta: ${goal.name}`, authorId: myUid, timestamp: nowIso() } }));
        } catch (e) {
          console.error('addGoal error:', e);
          throw e;
        }
      },

      updateGoal: async (goalId, data) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const goals = g.goals || [];
            if (!goals.some((gg: any) => gg.id === goalId)) throw new Error('Meta não encontrada');
            const updatedGoals = goals.map((gg: any) => (gg.id === goalId ? { ...gg, ...data } : gg));
            tx.update(ref, cleanUndefinedDeep({ goals: updatedGoals, lastActivity: { action: 'Meta Atualizada', authorId: myUid, timestamp: nowIso() } }));
          });
          return true;
        } catch (e) {
          console.error('updateGoal error:', e);
          return false;
        }
      },

      syncGoals: async (goals) => {
        const { activeGroupId } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return false;
        try {
          await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep({ goals, lastActivity: { action: 'Metas Sincronizadas', authorId: myUid, timestamp: nowIso() } }));
          return true;
        } catch (e) {
          console.error('syncGoals error:', e);
          return false;
        }
      },

      addGoalContribution: async (goalId, amount, contributorRole, contributorUidOverride) => {
        const { activeGroupId, coupleMode } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || !myUid) return;
        const contributorUid = contributorUidOverride || (coupleMode === 'offline' ? (contributorRole === 'guest' ? OFFLINE_GUEST_UID : myUid) : myUid);
        const timestamp = nowIso();
        try {
          await runTransaction(db, async (tx) => {
            const ref = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(ref);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            const effectiveRole: CoupleRole | null = coupleMode === 'offline' ? (contributorRole || 'owner') : roleFromGroup(g, contributorUid);
            if (!effectiveRole) throw new Error('Usuário não pertence ao grupo');
            const goalsArr = g.goals || [];
            const goal = goalsArr.find((gg) => (gg as any).id === goalId);
            if (!goal) throw new Error('Meta não encontrada');
            const safeAmount = Number(amount || 0);
            const payment: MemberPayment = cleanUndefinedDeep({ id: generateId('goalpay_'), memberUid: contributorUid, role: effectiveRole, amount: Number(safeAmount.toFixed(2)), createdAt: timestamp, referenceId: goalId });
            const newSaved = Number((((goal as any).savedAmount || 0) + safeAmount).toFixed(2));
            const target = Number((goal as any).targetAmount || 0);
            const completed = target > 0 && newSaved >= target - 0.01;
            const updatedGoal: CoupleGoal = cleanUndefinedDeep({
              ...(goal as any),
              contributions: [...(((goal as any).contributions || []) as any[]), payment],
              savedAmount: newSaved,
              status: completed ? 'completed' : (goal as any).status,
              completedAt: completed ? (goal as any).completedAt || timestamp : (goal as any).completedAt
            });
            const updatedGoals = goalsArr.map((gg) => ((gg as any).id === goalId ? updatedGoal : gg));
            const txEntry: CoupleTransaction = cleanUndefinedDeep({
              id: generateId('tx_'),
              type: 'goal-contribution',
              description: `${effectiveRole === 'guest' ? 'Parceiro' : 'Você'} depositou na meta: ${(goal as any).name}`,
              amount: Number(safeAmount.toFixed(2)),
              paidBy: contributorUid,
              beneficiary: 'shared',
              createdAt: timestamp,
              metadata: { goalId, role: effectiveRole, mode: coupleMode }
            });
            const updates: any = { goals: updatedGoals, transactions: arrayUnion(txEntry), lastActivity: { action: `Depósito em meta: ${(goal as any).name}`, authorId: contributorUid, timestamp } };
            if (coupleMode === 'offline' && !g.guest) {
              updates.guest = OFFLINE_GUEST_PROFILE;
            }
            tx.update(ref, cleanUndefinedDeep(updates));
          });
        } catch (e) {
          console.error('addGoalContribution error:', e);
          throw e;
        }
      },

      kickGuest: async (options = { convertDebtsToPersonal: false }) => {
        const { activeGroupId, myRole } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || myRole !== 'owner' || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const gRef = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(gRef);
            if (!snap.exists()) return;
            const g = sanitizeGroupData(snap.data() as CoupleGroup);
            if (!g.guest) return;
            const updates: any = { guest: null, lastActivity: { action: 'Guest Removido', authorId: myUid, timestamp: nowIso() } };
            if (options.convertDebtsToPersonal && g.debts) {
              updates.debts = g.debts.map((d: any) => (d.isShared ? { ...d, isShared: false, name: `${d.name} (Ex-Casal)` } : d));
            }
            tx.update(gRef, cleanUndefinedDeep(updates));
          });
          return true;
        } catch (e) {
          console.error('kickGuest error:', e);
          return false;
        }
      },

      transferOwnership: async (toUid) => {
        const { activeGroupId, myRole, groupData } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || myRole !== 'owner' || !groupData || !myUid) return false;
        try {
          await runTransaction(db, async (tx) => {
            const gRef = doc(db, 'couple_groups_v2', activeGroupId);
            const snap = await tx.get(gRef);
            if (!snap.exists()) throw new Error('Grupo inexistente');
            const g = snap.data() as CoupleGroup;
            const oldOwner = g.owner;
            const newOwner = g.guest;
            if (!newOwner || newOwner.uid !== toUid) throw new Error('Guest inválido');
            tx.update(gRef, cleanUndefinedDeep({ owner: newOwner, guest: oldOwner ? { ...oldOwner } : null, lastActivity: { action: 'Posse Transferida', authorId: myUid, timestamp: nowIso() } }));
          });
          set({ myRole: 'guest' });
          return true;
        } catch (e) {
          console.error('transferOwnership error:', e);
          return false;
        }
      },

      archiveOrDeleteGroup: async (archive) => {
        const { activeGroupId, myRole } = get();
        const myUid = auth.currentUser?.uid;
        if (!activeGroupId || myRole !== 'owner' || !myUid) return false;
        try {
          if (archive) {
            await updateDoc(doc(db, 'couple_groups_v2', activeGroupId), cleanUndefinedDeep({ archived: true, lastActivity: { action: 'Grupo Arquivado', authorId: myUid, timestamp: nowIso() } }));
          } else {
            await deleteDoc(doc(db, 'couple_groups_v2', activeGroupId));
          }
          set({ activeGroupId: null, groupData: null, myRole: null, pendingSettlements: [] });
          return true;
        } catch (e) {
          console.error('archiveOrDeleteGroup error:', e);
          return false;
        }
      }
    }),
    {
      // ✅ FIX 2: Escrito corretamente como "partialize" em vez de "partialialize"
      name: 'couple-storage-v2-final',
      storage: createJSONStorage(() => capacitorStorage),
      partialize: (state: any) => ({ activeGroupId: state.activeGroupId, coupleMode: state.coupleMode })
    }
  )
);
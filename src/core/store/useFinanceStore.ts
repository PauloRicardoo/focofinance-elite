// src/core/store/useFinanceStore.ts
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { signInAnonymously } from 'firebase/auth';
import { auth } from '@/core/services/firebase';
import { Preferences } from '@capacitor/preferences';
import { toast } from 'sonner';

// ✅ IMPORTAÇÃO DO CATÁLOGO E SOM
import { MASTER_ACHIEVEMENTS } from '@/core/constants/achievements';
import { playSound } from '@/lib/sounds';

import {
  User,
  AppSettings,
  Debt,
  SavingsGoal,
  Expense,
  FixedExpense,
  Income,
  Promotion,
  PaidByType,
  Installment,
  InstallmentStatus
} from '@/core/types/finance';

const capacitorStorage = {
  getItem: async (name: string) => {
    const { value } = await Preferences.get({ key: name });
    return value ?? null;
  },
  setItem: async (name: string, value: string) => {
    await Preferences.set({ key: name, value });
  },
  removeItem: async (name: string) => {
    await Preferences.remove({ key: name });
  }
};

type ThemeId = AppSettings['theme'];

export interface ExtendedSettings extends AppSettings {
  notificationLevel: 'low' | 'normal' | 'high';
  debtNotifyMode: 'all' | 'critical';
  visibleTabs: string[];
  showFab: boolean;
  unlockedThemes: string[];
}

type CoupleDebtLink = {
  isCouple: boolean;
  groupId?: string | null;
  coupleDebtId?: string | null;
};

interface FinanceStore {
  user: User & { xp: number; level: number; achievementsUnlocked: string[] };
  settings: ExtendedSettings;
  debts: Debt[];
  incomes: Income[];
  expenses: Expense[];
  fixedExpenses: FixedExpense[];
  savingsGoals: SavingsGoal[];
  achievements: any[];
  promotions: Promotion[];
  customCategories: { debts: string[]; expenses: string[] };
  coupleMode: { enabled: boolean; groupId: string | null };
  coupleLinks: Record<string, CoupleDebtLink>;

  initAuth: () => Promise<void>;
  updateUser: (data: Partial<User>) => void;
  addXP: (amount: number) => void;
  unlockTheme: (themeId: string) => void;
  updateSettings: (data: Partial<ExtendedSettings>) => void;
  toggleTab: (tabId: string) => void;
  toggleFab: () => void;
  setTheme: (themeId: ThemeId) => void;
  clearAllData: () => void;
  addCustomCategory: (type: 'debts' | 'expenses', name: string) => void;
  addDebt: (debt: Debt) => void;
  updateDebt: (id: string, data: Partial<Debt>) => void;
  deleteDebt: (id: string) => void;
  payInstallment: (debtId: string, installmentId: string, paidBy: PaidByType, amount?: number) => { success: boolean; missing: number };
  unpayInstallment: (debtId: string, installmentId: string) => void;
  addIncome: (income: Income) => void;
  updateIncome: (id: string, data: Partial<Income>) => void;
  deleteIncome: (id: string) => void;
  addExpense: (expense: Expense) => void;
  updateExpense: (id: string, data: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;
  addFixedExpense: (expense: FixedExpense) => void;
  updateFixedExpense: (id: string, data: Partial<FixedExpense>) => void;
  payFixedExpense: (id: string, month: string, paidBy: PaidByType) => void;
  deleteFixedExpense: (id: string) => void;
  addSavingsGoal: (goal: SavingsGoal) => void;
  updateSavingsGoal: (id: string, data: Partial<SavingsGoal>) => void;
  deleteSavingsGoal: (id: string) => void;
  checkBalance: (amount: number) => { hasBalance: boolean; missing: number };
  syncCoupleData: (groupData: any) => void;
  linkDebtToCouple: (debtId: string, groupId: string | null, coupleDebtId?: string | null) => void;
  unlinkDebtFromCouple: (debtId: string) => void;
  checkAchievements: () => void; 
}

export const useFinanceStore = create<FinanceStore>()(
  persist(
    (set, get) => ({
      user: {
        id: 'user_default',
        name: 'Usuário',
        salaryDay: 5,
        level: 1,
        xp: 0,
        avatarIcon: 'star',
        themesUnlocked: ['theme-light', 'theme-neon'],
        soundsUnlocked: ['default'],
        salary: 0,
        achievementsUnlocked: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      },

      settings: {
        theme: 'theme-light', 
        currency: 'BRL',
        locale: 'pt-BR',
        soundEnabled: true,
        soundPack: 'default',
        privacyMode: false,
        notifyDebts: true,
        notifyGoals: true,
        notifyScore: true,
        notifyPromos: true,
        showPromotions: true,
        premium: false,
        notificationLevel: 'normal',
        debtNotifyMode: 'all',
        dismissedAlerts: [],
        visibleTabs: ['home', 'debts', 'income', 'savings', 'calendar', 'couple', 'notes', 'tasks', 'settings'],
        showFab: true,
        unlockedThemes: ['theme-light', 'theme-neon']
      },

      debts: [],
      incomes: [],
      expenses: [],
      fixedExpenses: [],
      savingsGoals: [],
      achievements: [],
      promotions: [],
      customCategories: { debts: [], expenses: [] },
      coupleMode: { enabled: false, groupId: null },
      coupleLinks: {},

      initAuth: async () => {
        if (!auth.currentUser) {
          try { await signInAnonymously(auth); } catch (e) { console.error(e); }
        }
        const uid = auth.currentUser?.uid;
        if (uid) {
          set((s) => (s.user.id === uid ? {} : { user: { ...s.user, id: uid, updatedAt: new Date().toISOString() } }));
        }
      },

      updateUser: (data) => set((s) => ({ user: { ...s.user, ...data, updatedAt: new Date().toISOString() } })),

      // ✅ MOTOR DE XP BLINDADO COM TRY/CATCH
      addXP: (amount) => {
        set((state) => {
          try {
            const currentXP = state.user.xp || 0;
            let currentLevel = state.user.level || 1;
            let newTotalXP = currentXP + amount;

            const xpBase = 100;
            const multiplier = 1.5;
            let xpForNextLevel = Math.floor(xpBase * Math.pow(multiplier, currentLevel - 1));

            let levelUpOccurred = false;

            while (newTotalXP >= xpForNextLevel && xpForNextLevel > 0) {
              newTotalXP -= xpForNextLevel; 
              currentLevel++; 
              xpForNextLevel = Math.floor(xpBase * Math.pow(multiplier, currentLevel - 1)); 
              levelUpOccurred = true;
            }

            if (levelUpOccurred) {
              playSound('levelup' as any); 
              toast.success(`⚡ LEVEL UP! Você atingiu o Nível ${currentLevel} ⚡`);
            }

            return {
              user: {
                ...state.user,
                level: currentLevel,
                xp: newTotalXP, 
                updatedAt: new Date().toISOString()
              }
            };
          } catch (e) {
            console.error("Erro no motor de XP:", e);
            return state;
          }
        });
        get().checkAchievements(); 
      },

      // ✅ CONQUISTAS BLINDADAS COM NUMBER() E TRY/CATCH
      checkAchievements: () => {
        try {
          const state = get();
          const { user, debts, incomes, savingsGoals } = state;
          const currentUnlocked = user.achievementsUnlocked || [];

          const pending = MASTER_ACHIEVEMENTS.filter(a => !currentUnlocked.includes(a.id));

          pending.forEach(achievement => {
            let reached = false;
            const { type, value } = achievement.requirement;

            switch (type) {
              case 'debt_created':
                reached = debts.length >= value;
                break;
              case 'incomes_count':
                reached = incomes.length >= value;
                break;
              case 'level_reached':
                reached = (user.level || 1) >= value;
                break;
              case 'savings_milestone':
                const totalSaved = savingsGoals.reduce((acc, g) => acc + (Number(g.currentAmount) || 0), 0);
                reached = totalSaved >= value;
                break;
              case 'installment_paid':
                const paidCount = debts.reduce((acc, d) => 
                  acc + (d.installments?.filter(i => i.status === 'paid').length || 0), 0);
                reached = paidCount >= value;
                break;
            }

            if (reached) {
              set((s) => ({
                user: {
                  ...s.user,
                  achievementsUnlocked: [...s.user.achievementsUnlocked, achievement.id],
                }
              }));
              
              get().addXP(achievement.xpReward);

              if (achievement.unlocksTheme) {
                get().unlockTheme(achievement.unlocksTheme);
              }

              playSound('achievement' as any);
              toast.success(`🏆 CONQUISTA: ${achievement.name}`, {
                description: achievement.description,
              });
            }
          });
        } catch (e) {
          console.error("Erro ao checar conquistas:", e);
        }
      },

      unlockTheme: (themeId) => set((s) => ({
        settings: { 
          ...s.settings, 
          unlockedThemes: Array.from(new Set([...(s.settings.unlockedThemes || []), themeId])) 
        }
      })),

      updateSettings: (data) => set((s) => ({ settings: { ...s.settings, ...data } })),

      toggleTab: (tabId) => set((s) => {
        const tabs = s.settings.visibleTabs.includes(tabId)
          ? s.settings.visibleTabs.filter((t) => t !== tabId)
          : [...s.settings.visibleTabs, tabId];
        return { settings: { ...s.settings, visibleTabs: tabs } };
      }),

      toggleFab: () => set((s) => ({
        settings: { ...s.settings, showFab: !s.settings.showFab }
      })),

      setTheme: (theme) => set((s) => ({ settings: { ...s.settings, theme } })),

      addCustomCategory: (type, name) => set((s) => ({
        customCategories: { ...s.customCategories, [type]: [...(s.customCategories[type] || []), name] }
      })),

      linkDebtToCouple: (debtId, groupId, coupleDebtId) => set((s) => ({
        coupleLinks: { ...s.coupleLinks, [debtId]: { isCouple: true, groupId, coupleDebtId } }
      })),

      unlinkDebtFromCouple: (debtId) => set((s) => {
        const copy = { ...s.coupleLinks };
        delete copy[debtId];
        return { coupleLinks: copy };
      }),

      addDebt: (debt) => {
        set((s) => ({ debts: [...s.debts, debt] }));
        get().checkAchievements(); 
      },

      updateDebt: (id, data) => set((s) => ({
        debts: s.debts.map((d) => d.id === id ? { ...d, ...data, updatedAt: new Date().toISOString() } : d)
      })),

      deleteDebt: (id) => set((s) => ({
        debts: s.debts.filter((d) => d.id !== id),
        coupleLinks: (() => { const l = { ...s.coupleLinks }; delete l[id]; return l; })()
      })),

      payInstallment: (debtId, installmentId, paidBy, amount) => {
        const debt = get().debts.find((d) => d.id === debtId);
        if (!debt) return { success: false, missing: 0 };
        const inst = debt.installments?.find((i) => i.id === installmentId);
        if (!inst || inst.status === 'paid') return { success: false, missing: 0 };
        const value = Number(amount) || Number((inst as any).value || 0);

        if (paidBy === 'user1') {
          const check = get().checkBalance(value);
          if (!check.hasBalance) return { success: false, missing: check.missing };
        }

        set((s) => ({
          debts: s.debts.map((d) => {
            if (d.id !== debtId) return d;
            const installments = d.installments?.map((i) => i.id === installmentId ? {
              ...i, status: 'paid' as InstallmentStatus, paidAt: new Date().toISOString(), paidBy, paidAmount: value
            } : i);
            const totalPaid = installments?.reduce((acc, it: any) => acc + Number(it.paidAmount || 0), 0);
            return { ...d, installments, paidAmount: totalPaid };
          })
        }));
        get().checkAchievements(); 
        return { success: true, missing: 0 };
      },

      unpayInstallment: (debtId, installmentId) => set((s) => ({
        debts: s.debts.map((d) => {
          if (d.id !== debtId) return d;
          const installments = d.installments?.map((i: any) => i.id === installmentId ? {
            ...i, status: 'pending', paidAt: undefined, paidBy: undefined, paidAmount: 0
          } : i);
          const totalPaid = installments?.reduce((acc, it: any) => acc + Number(it.paidAmount || 0), 0);
          return { ...d, installments, paidAmount: totalPaid };
        })
      })),

      addIncome: (income) => {
        set((s) => ({ incomes: [...s.incomes, income] }));
        get().checkAchievements(); 
      },
      updateIncome: (id, data) => set((s) => ({ incomes: s.incomes.map((i) => i.id === id ? { ...i, ...data } : i) })),
      deleteIncome: (id) => set((s) => ({ incomes: s.incomes.filter((i) => i.id !== id) })),

      addExpense: (expense) => set((s) => ({ expenses: [...s.expenses, expense] })),
      updateExpense: (id, data) => set((s) => ({ expenses: s.expenses.map((e) => e.id === id ? { ...e, ...data } : e) })),
      deleteExpense: (id) => set((s) => ({ expenses: s.expenses.filter((e) => e.id !== id) })),

      addFixedExpense: (exp) => set((s) => ({ fixedExpenses: [...s.fixedExpenses, exp] })),
      updateFixedExpense: (id, data) => set((s) => ({ fixedExpenses: s.fixedExpenses.map((f) => f.id === id ? { ...f, ...data } : f) })),
      payFixedExpense: (id, month, paidBy) => set((s) => ({
        fixedExpenses: s.fixedExpenses.map((f) => f.id === id ? {
          ...f, paymentHistory: [...(f.paymentHistory || []), { month, paidBy, paidAt: new Date().toISOString() }]
        } : f)
      })),
      deleteFixedExpense: (id) => set((s) => ({ fixedExpenses: s.fixedExpenses.filter((f) => f.id !== id) })),

      addSavingsGoal: (goal) => {
        set((s) => ({ savingsGoals: [...s.savingsGoals, goal] }));
        get().checkAchievements(); 
      },
      updateSavingsGoal: (id, data) => {
        set((s) => ({ savingsGoals: s.savingsGoals.map((g) => g.id === id ? { ...g, ...data } : g) }));
        get().checkAchievements(); 
      },
      deleteSavingsGoal: (id) => set((s) => ({ savingsGoals: s.savingsGoals.filter((g) => g.id !== id) })),

      // ✅ CÁLCULO DE SALDO SEGURO (EVITA NaN)
      checkBalance: (amount) => {
        const s = get(); const now = new Date();
        const safeAmount = Number(amount) || 0;

        const inc = s.incomes.filter(i => new Date(i.date).getMonth() === now.getMonth()).reduce((a, b) => a + Number(b.amount || 0), 0);
        const hasSal = s.incomes.some(i => i.category === 'salario');
        const totalInc = inc + (hasSal ? 0 : Number(s.user.salary || 0));
        
        const fixed = s.fixedExpenses.reduce((a, b) => a + Number(b.amount || 0), 0);
        const variable = s.expenses.filter(e => new Date(e.date).getMonth() === now.getMonth()).reduce((a, b) => a + Number(b.amount || 0), 0);
        
        const paidDebts = s.debts.reduce((a, d) => a + (d.installments?.filter((i: any) => i.status === 'paid' && new Date(i.paidAt).getMonth() === now.getMonth()).reduce((sum, i: any) => sum + Number(i.paidAmount || 0), 0) || 0), 0);
        
        const bal = totalInc - fixed - variable - paidDebts;
        return { hasBalance: bal >= safeAmount, missing: Math.max(0, safeAmount - bal) };
      },

      syncCoupleData: (groupData) => {
        if (!groupData) return;
        set((s) => {
          const cDebts = groupData.debts || [];
          const currentDebts = [...s.debts];
          cDebts.forEach((cd: any) => {
            const i = currentDebts.findIndex(d => d.id === cd.id);
            if (i >= 0) currentDebts[i] = { ...currentDebts[i], ...cd, isShared: true, coupleGroupId: groupData.id };
            else currentDebts.push({ ...cd, isShared: true, coupleGroupId: groupData.id });
          });
          const cGoals = groupData.goals || [];
          const currentGoals = [...s.savingsGoals];
          cGoals.forEach((cg: any) => {
            const i = currentGoals.findIndex(g => g.id === cg.id);
            if (i >= 0) currentGoals[i] = { ...currentGoals[i], ...cg, isShared: true, coupleGroupId: groupData.id };
            else currentGoals.push({ ...cg, isShared: true, coupleGroupId: groupData.id });
          });
          return { debts: currentDebts, savingsGoals: currentGoals };
        });
      },

      clearAllData: () => set((s) => ({
        debts: [], incomes: [], expenses: [], fixedExpenses: [], savingsGoals: [], achievements: [],
        customCategories: { debts: [], expenses: [] }, coupleLinks: {},
        user: { ...s.user, xp: 0, level: 1, salary: 0, achievementsUnlocked: [] }
      }))
    }),
    {
      name: 'foco-finance-storage-v17-elite-light',
      storage: createJSONStorage(() => capacitorStorage)
    }
  )
);
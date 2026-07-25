// src/core/store/slices/financeSlice.ts

import { StateCreator } from 'zustand';
import { generateId } from '../../utils/helpers';
import { SEED_PROMOTIONS } from '@/lib/seedData';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import type { CoupleDebt } from '@/features/couple/types';

import type {
  Debt,
  Income,
  Expense,
  FixedExpense,
  Promotion,
  Installment,
  PaidByType,
  SavingsGoal
} from '../../types/finance';

type RootStore = any;

const XP_CONFIG = {
  FIRST_DEBT: 100,
  ADD_DEBT: 20,
  PAY_INSTALLMENT: 10,
  CLEAR_DEBT: 50,
  ADD_INCOME: 15
};

const nowIso = () => new Date().toISOString();

function isDatePast(date?: string) {
  if (!date) return false;
  return new Date(date) < new Date();
}

function generateInstallments(startDate: string, dueDay: number, count: number, value: number): Installment[] {
  const base = new Date(startDate);

  return Array.from({ length: count }).map((_, i) => {
    const d = new Date(base);
    d.setMonth(d.getMonth() + i);

    const desiredDay = Math.min(Math.max(1, dueDay), 28);
    d.setDate(desiredDay);

    return {
      id: generateId(),
      number: i + 1,
      value,
      dueDate: d.toISOString(),
      status: 'pending',
      paidAmount: 0,
      payments: {}
    } as Installment;
  });
}

function getDebtTotal(d: any): number {
  const a = Number(d?.amount);
  if (Number.isFinite(a) && a > 0) return a;

  const tv = Number(d?.totalValue);
  if (Number.isFinite(tv) && tv > 0) return tv;

  const iv = Number(d?.installmentValue);
  const ic = Number(d?.installmentsCount);
  if (Number.isFinite(iv) && Number.isFinite(ic) && iv > 0 && ic > 0) return iv * ic;

  return 0;
}

function getDebtPaid(d: any): number {
  if (typeof d?.paidAmount === 'number') return Number(d.paidAmount);

  if (Array.isArray(d?.installments) && d.installments.length > 0) {
    return d.installments.reduce((acc: number, inst: any) => {
      if (typeof inst?.paidAmount === 'number') return acc + Number(inst.paidAmount);
      if (inst?.payments && typeof inst.payments === 'object') {
        const paymentsObj = inst.payments as Record<string, number>;
        const paidInInstallment = Object.values(paymentsObj).reduce(
          (sum, v) => sum + (Number.isFinite(Number(v)) ? Number(v) : 0),
          0
        );
        return acc + paidInInstallment;
      }
      return acc;
    }, 0);
  }

  if (Array.isArray(d?.payments)) {
    return d.payments.reduce((acc: number, p: any) => acc + Number(p?.amount ?? 0), 0);
  }

  return Number(d?.paid ?? d?.paid_value ?? 0);
}

function getDebtDueDate(d: any): string | undefined {
  return d?.dueDate ?? d?.startDate ?? (Array.isArray(d?.installments) ? d.installments[0]?.dueDate : undefined);
}

/**
 * ✅ Mapeamento: finance Debt -> CoupleDebt
 */
function toCoupleDebt(personalDebt: any): CoupleDebt {
  const now = nowIso();

  const totalValue = getDebtTotal(personalDebt);
  const paidAmount = getDebtPaid(personalDebt);
  const amount = totalValue;

  return {
    id: String(personalDebt.id),
    name: String(personalDebt.name ?? personalDebt.title ?? 'Dívida'),
    amount,
    isShared: true,
    dueDate: getDebtDueDate(personalDebt),
    status: paidAmount >= totalValue - 0.01 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending',
    payments: [],
    paidAmount,
    installments: Array.isArray(personalDebt.installments) ? personalDebt.installments : [],
    createdAt: personalDebt.createdAt ?? now,
    updatedAt: now,
    linkedPersonalDebtId: String(personalDebt.id),

    totalValue,
    installmentsCount: Number(personalDebt.installmentsCount ?? 1),
    installmentValue: Number(personalDebt.installmentValue ?? 0),
    startDate: personalDebt.startDate ?? now,
    recurrence: personalDebt.recurrence ?? 'mensal',
    autoPay: Boolean(personalDebt.autoPay ?? false),
    category: personalDebt.category ?? 'outros',
    installmentStatusMode: 'finance'
  };
}

type CoupleLink = { groupId: string; coupleDebtId: string };

export interface FinanceSlice {
  debts: Debt[];
  incomes: Income[];
  expenses: Expense[];
  fixedExpenses: FixedExpense[];
  promotions: Promotion[];
  savingsGoals: SavingsGoal[];
  customCategories: { debts: string[]; expenses: string[] };

  coupleLinks: {
    debts: Record<string, CoupleLink>;
  };

  addDebt: (debt: any) => void;
  updateDebt: (id: string, updates: Partial<Debt>) => void;
  deleteDebt: (id: string) => void;

  payInstallment: (
    debtId: string,
    installmentId: string,
    paidBy?: PaidByType,
    amount?: number,
    payMode?: 'share' | 'full'
  ) => { success: boolean; missing?: number };

  unpayInstallment: (debtId: string, installmentId: string) => void;

  addIncome: (income: any) => void;
  updateIncome: (id: string, updates: any) => void;
  deleteIncome: (id: string) => void;

  addExpense: (expense: any) => void;
  updateExpense: (id: string, updates: any) => void;
  deleteExpense: (id: string) => void;

  addFixedExpense: (fixed: any) => void;
  updateFixedExpense: (id: string, updates: any) => void;
  deleteFixedExpense: (id: string) => void;

  addPromotion: (promo: any) => void;
  updatePromotion: (id: string, updates: any) => void;
  deletePromotion: (id: string) => void;

  addSavingsGoal: (goal: any) => void;
  addToSavings: (id: string, amount: number) => void;

  addCustomCategory: (type: 'debts' | 'expenses', category: string) => void;

  getTotalDebt: () => number;
  getTotalPaidDebt: () => number;
  getMonthlyIncome: () => number;
  getMonthlyExpenses: () => number;
  getCurrentBalance: () => number;
  getTotalBalance: () => number;
  getUpcomingInstallments: (days: number) => Installment[];
}

export const createFinanceSlice: StateCreator<
  RootStore,
  [['zustand/persist', unknown]],
  [],
  FinanceSlice
> = (set, get) => ({
  debts: [],
  incomes: [],
  expenses: [],
  fixedExpenses: [],
  savingsGoals: [],
  promotions: SEED_PROMOTIONS.map((p) => ({ ...p, createdAt: nowIso() })),
  customCategories: { debts: [], expenses: [] },

  coupleLinks: { debts: {} },

  addDebt: (data) => {
    const id = String(data?.id || generateId());

    const hasInstallmentsFromPayload = Array.isArray(data?.installments) && data.installments.length > 0;

    const startDate = String(data?.startDate || data?.purchaseDate || nowIso());
    const dueDay = Number(data?.dueDay || new Date().getDate());
    const count = Math.max(1, Number(data?.installmentsCount || 1));

    const totalFromPayload = Number(data?.totalValue);
    const installmentValueFromPayload = Number(data?.installmentValue);

    const installmentValue =
      Number.isFinite(installmentValueFromPayload) && installmentValueFromPayload > 0
        ? installmentValueFromPayload
        : Number.isFinite(totalFromPayload) && totalFromPayload > 0
        ? totalFromPayload / count
        : 0;

    const installments: Installment[] = hasInstallmentsFromPayload
      ? (data.installments as any[]).map((i) => ({
          ...i,
          paidAmount: typeof i?.paidAmount === 'number' ? i.paidAmount : 0,
          payments: typeof i?.payments === 'object' && i.payments ? i.payments : {},
          status: i?.status || 'pending'
        }))
      : generateInstallments(startDate, dueDay, count, Number(installmentValue.toFixed(2)));

    const payload: any = {
      ...data,
      id,
      installments,
      totalValue:
        Number.isFinite(totalFromPayload) && totalFromPayload > 0
          ? totalFromPayload
          : Number(installmentValue.toFixed(2)) * count,
      installmentsCount: count,
      installmentValue: Number(installmentValue.toFixed(2)),
      createdAt: data?.createdAt || nowIso(),
      updatedAt: nowIso()
    };

    set((s: any) => ({
      debts: [...(s.debts || []), payload]
    }));

    get().addXp?.((get().debts || []).length === 0 ? XP_CONFIG.FIRST_DEBT : XP_CONFIG.ADD_DEBT);

    const groupId = useCoupleStore.getState().activeGroupId;
    if (payload?.isShared && groupId) {
      const coupleDebt = toCoupleDebt(payload);

      useCoupleStore
        .getState()
        .addDebt(coupleDebt)
        .then(() => {
          set((s: any) => ({
            coupleLinks: {
              ...(s.coupleLinks || { debts: {} }),
              debts: {
                ...((s.coupleLinks?.debts) || {}),
                [id]: { groupId, coupleDebtId: coupleDebt.id }
              }
            }
          }));
        })
        .catch(() => {});
    }
  },

  updateDebt: (id, up) => {
    set((s: any) => ({
      debts: (s.debts || []).map((d: any) => (d.id === id ? { ...d, ...up, updatedAt: nowIso() } : d))
    }));

    const link = get().coupleLinks?.debts?.[id];

    if (link?.groupId && link?.coupleDebtId) {
      const updated = (get().debts || []).find((d: any) => d.id === id);
      if (!updated) return;

      const shouldBeShared = Boolean((updated as any)?.isShared);

      if (!shouldBeShared) {
        useCoupleStore.getState().removeDebt(link.coupleDebtId).catch(() => {});
        set((s: any) => {
          const next = { ...((s.coupleLinks?.debts) || {}) };
          delete next[id];
          return { coupleLinks: { ...(s.coupleLinks || { debts: {} }), debts: next } };
        });
        return;
      }

      const coupleDebt = toCoupleDebt(updated);
      useCoupleStore.getState().updateDebt(link.coupleDebtId, coupleDebt).catch(() => {});
      return;
    }

    const updated = (get().debts || []).find((d: any) => d.id === id);
    const groupId = useCoupleStore.getState().activeGroupId;

    if (updated && (updated as any)?.isShared && groupId) {
      const coupleDebt = toCoupleDebt(updated);
      useCoupleStore
        .getState()
        .addDebt(coupleDebt)
        .then(() => {
          set((s: any) => ({
            coupleLinks: {
              ...(s.coupleLinks || { debts: {} }),
              debts: { ...((s.coupleLinks?.debts) || {}), [id]: { groupId, coupleDebtId: coupleDebt.id } }
            }
          }));
        })
        .catch(() => {});
    }
  },

  deleteDebt: (id) => {
    const link = get().coupleLinks?.debts?.[id];

    set((s: any) => {
      const next = { ...((s.coupleLinks?.debts) || {}) };
      delete next[id];

      return {
        debts: (s.debts || []).filter((d: any) => d.id !== id),
        coupleLinks: { ...(s.coupleLinks || { debts: {} }), debts: next }
      };
    });

    if (link?.groupId && link?.coupleDebtId) {
      useCoupleStore.getState().removeDebt(link.coupleDebtId).catch(() => {});
    }
  },

  payInstallment: (debtId, instId, paidBy, amount, payMode = 'full') => {
    const state = get();
    const debt = (state.debts || []).find((d: any) => d.id === debtId);
    if (!debt) return { success: false, missing: 0 };

    const installment = (debt.installments || []).find((i: any) => i.id === instId);
    if (!installment || installment.status === 'paid') return { success: false, missing: 0 };

    const valueToPay = typeof amount === 'number' ? amount : Number(installment.value || 0);

    if (paidBy === 'user1' && get().checkBalance) {
      const check = get().checkBalance(valueToPay);
      if (!check.hasBalance) return { success: false, missing: check.missing };
    }

    const payerKey = paidBy || ('user1' as PaidByType);

    set((s: any) => ({
      debts: (s.debts || []).map((d: any) => {
        if (d.id !== debtId) return d;
        return {
          ...d,
          updatedAt: nowIso(),
          installments: (d.installments || []).map((i: any) => {
            if (i.id !== instId) return i;
            return {
              ...i,
              status: 'paid',
              paidAt: nowIso(),
              paidBy: payerKey,
              paidAmount: valueToPay,
              payments: { ...(i.payments || {}), [payerKey]: valueToPay }
            };
          })
        };
      })
    }));

    get().addXp?.(XP_CONFIG.PAY_INSTALLMENT);

    const updatedDebt = (get().debts || []).find((d: any) => d.id === debtId);
    if (updatedDebt && (updatedDebt.installments || []).every((ii: any) => ii.status === 'paid')) {
      get().addXp?.(XP_CONFIG.CLEAR_DEBT);
    }

    get().checkAndUnlockAchievements?.();

    const link = get().coupleLinks?.debts?.[debtId];
    if (link?.coupleDebtId && updatedDebt?.isShared) {
      useCoupleStore.getState().payDebt(link.coupleDebtId, valueToPay, {
        kind: payMode,
        note: `Parcela ${installment.number} paga pelo painel.`
      }).catch(() => {});
    }

    return { success: true, missing: 0 };
  },

  unpayInstallment: (debtId, instId) => {
    set((s: any) => ({
      debts: (s.debts || []).map((d: any) =>
        d.id !== debtId
          ? d
          : {
              ...d,
              updatedAt: nowIso(),
              installments: (d.installments || []).map((i: any) =>
                i.id === instId
                  ? {
                      ...i,
                      status: isDatePast(i.dueDate) ? 'late' : 'pending',
                      paidAt: undefined,
                      paidBy: undefined,
                      paidAmount: 0,
                      payments: {}
                    }
                  : i
              )
            }
      )
    }));

    const link = get().coupleLinks?.debts?.[debtId];
    if (link?.coupleDebtId) {
      const updated = (get().debts || []).find((d: any) => d.id === debtId);
      if (updated && (updated as any)?.isShared) {
        useCoupleStore.getState().updateDebt(link.coupleDebtId, toCoupleDebt(updated)).catch(() => {});
      }
    }
  },

  addIncome: (inc) => {
    const id = String(inc?.id || generateId());

    set((s: any) => ({
      incomes: [...(s.incomes || []), { ...inc, id, createdAt: inc?.createdAt || nowIso() }]
    }));

    get().addXp?.(XP_CONFIG.ADD_INCOME);
    get().checkAndUnlockAchievements?.();
  },

  updateIncome: (id, up) =>
    set((s: any) => ({
      incomes: (s.incomes || []).map((i: any) => (i.id === id ? { ...i, ...up } : i))
    })),

  deleteIncome: (id) => set((s: any) => ({ incomes: (s.incomes || []).filter((i: any) => i.id !== id) })),

  addExpense: (exp) =>
    set((s: any) => ({ expenses: [...(s.expenses || []), { ...exp, id: exp?.id || generateId() }] })),

  updateExpense: (id, up) =>
    set((s: any) => ({
      expenses: (s.expenses || []).map((e: any) => (e.id === id ? { ...e, ...up } : e))
    })),

  deleteExpense: (id) => set((s: any) => ({ expenses: (s.expenses || []).filter((e: any) => e.id !== id) })),

  addFixedExpense: (fix) =>
    set((s: any) => ({
      fixedExpenses: [...(s.fixedExpenses || []), { ...fix, id: fix?.id || generateId() }]
    })),

  updateFixedExpense: (id, up) =>
    set((s: any) => ({
      fixedExpenses: (s.fixedExpenses || []).map((f: any) => (f.id === id ? { ...f, ...up } : f))
    })),

  deleteFixedExpense: (id) =>
    set((s: any) => ({ fixedExpenses: (s.fixedExpenses || []).filter((f: any) => f.id !== id) })),

  addSavingsGoal: (goal) =>
    set((s: any) => ({
      savingsGoals: [...(s.savingsGoals || []), { ...goal, id: goal?.id || generateId(), currentAmount: 0 }]
    })),

  addToSavings: (id, amount) =>
    set((s: any) => ({
      savingsGoals: (s.savingsGoals || []).map((g: any) =>
        g.id === id ? { ...g, currentAmount: (g.currentAmount || 0) + amount } : g
      )
    })),

  addPromotion: (p) =>
    set((s: any) => ({ promotions: [...(s.promotions || []), { ...p, id: p?.id || generateId() }] })),

  updatePromotion: (id, up) =>
    set((s: any) => ({
      promotions: (s.promotions || []).map((p: any) => (p.id === id ? { ...p, ...up } : p))
    })),

  deletePromotion: (id) =>
    set((s: any) => ({ promotions: (s.promotions || []).filter((p: any) => p.id !== id) })),

  addCustomCategory: (type, cat) =>
    set((s: any) => ({
      customCategories: { ...s.customCategories, [type]: [...(s.customCategories?.[type] || []), cat] }
    })),

  // ✅ DASHBOARD ELITE: Pessoal + 50% Casal (Resolvendo sincronia)
  getTotalDebt: () => {
    const personal = (get().debts || []).reduce((acc: number, d: any) => {
      const pending = (d.installments || []).filter((i: any) => i.status !== 'paid')
        .reduce((s: number, i: any) => s + Number(i.value || 0), 0);
      return acc + (d.isShared ? pending / 2 : pending);
    }, 0);

    const coupleData = useCoupleStore.getState().groupData;
    const groupOnly = (coupleData?.debts || []).reduce((acc: number, gd: any) => {
      // ✅ A correção sugerida: Tipagem e busca correta do link
      const isLinked = Object.values(get().coupleLinks.debts).some((l: CoupleLink) => l.coupleDebtId === gd.id);
      if (isLinked) return acc;
      const pending = Number(gd.amount || 0) - Number(gd.paidAmount || 0);
      return acc + (pending / 2);
    }, 0);

    return personal + groupOnly;
  },

  getTotalPaidDebt: () =>
    (get().debts || []).reduce((a: number, d: any) => {
      const paidSum = (d.installments || [])
        .filter((i: any) => i.status === 'paid')
        .reduce((s: number, i: any) => s + Number(i.value || 0), 0);
      return a + (d.isShared ? paidSum / 2 : paidSum);
    }, 0),

  getMonthlyIncome: () => (get().incomes || []).reduce((a: number, i: any) => a + Number(i.amount || 0), 0),

  getMonthlyExpenses: () =>
    (get().expenses || []).reduce((a: number, e: any) => a + Number(e.amount || 0), 0) +
    (get().fixedExpenses || []).reduce((a: number, f: any) => a + Number(f.amount || 0), 0),

  getCurrentBalance: () => get().getMonthlyIncome() - get().getMonthlyExpenses(),

  getTotalBalance: () =>
    (get().incomes || []).reduce((a: number, i: any) => a + Number(i.amount || 0), 0) -
    (get().expenses || []).reduce((a: number, e: any) => a + Number(e.amount || 0), 0),

  getUpcomingInstallments: (days: number) => {
    const now = new Date();
    const limit = new Date();
    limit.setDate(now.getDate() + days);

    return (get().debts || []).flatMap((d: any) =>
      (d.installments || []).filter((i: any) => i.status !== 'paid' && new Date(i.dueDate) <= limit)
    );
  }
});
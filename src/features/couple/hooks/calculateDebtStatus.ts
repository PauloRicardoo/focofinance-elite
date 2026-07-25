// src/features/couple/hooks/calculateDebtStatus.ts

export type DebtPhase = 'pending' | 'partial' | 'quota_paid' | 'total_paid' | 'credit';

type PaymentsMap = Record<string, number>;

function toNum(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function getTotal(debt: any): number {
  // compat: finance totalValue / casal amount
  return toNum(debt?.totalValue ?? debt?.amount ?? debt?.value ?? debt?.total ?? 0);
}

function getPaidTotal(debt: any): number {
  const cached = toNum(debt?.paidAmount ?? 0);
  if (cached > 0) return cached;

  // casal: payments: MemberPayment[]
  if (Array.isArray(debt?.payments)) {
    return (debt.payments as any[]).reduce<number>((acc, p) => acc + toNum(p?.amount), 0);
  }

  // finance: installments[].payments: Record<string, number>
  if (Array.isArray(debt?.installments)) {
    return (debt.installments as any[]).reduce<number>((acc, inst) => {
      if (typeof inst?.paidAmount === 'number') return acc + inst.paidAmount;

      const payments = (inst?.payments ?? {}) as PaymentsMap;
      const sum = Object.values(payments).reduce<number>((s, v) => s + toNum(v), 0);
      return acc + sum;
    }, 0);
  }

  // map simples: {user1: 10, user2: 20} ou {uid: 10}
  if (debt?.payments && typeof debt.payments === 'object') {
    const map = debt.payments as PaymentsMap;
    return Object.values(map).reduce<number>((acc, v) => acc + toNum(v), 0);
  }

  return 0;
}

function getMyPaid(debt: any, userUid: string): number {
  if (!userUid) return 0;

  // casal: MemberPayment[]
  if (Array.isArray(debt?.payments)) {
    return (debt.payments as any[]).reduce<number>((acc, p) => {
      if (p?.memberUid !== userUid) return acc;
      return acc + toNum(p?.amount);
    }, 0);
  }

  // finance: installments payments[uid]
  if (Array.isArray(debt?.installments)) {
    return (debt.installments as any[]).reduce<number>((acc, inst) => {
      const payments = (inst?.payments ?? {}) as PaymentsMap;
      return acc + toNum(payments[userUid] ?? 0);
    }, 0);
  }

  // map simples payments[uid]
  if (debt?.payments && typeof debt.payments === 'object') {
    const map = debt.payments as PaymentsMap;
    return toNum(map[userUid] ?? 0);
  }

  return 0;
}

export function calculateDebtStatus(debt: any, userUid: string): DebtPhase {
  const total = getTotal(debt);
  if (total <= 0.01) return 'pending';

  const paidTotal = getPaidTotal(debt);
  const myPaid = getMyPaid(debt, userUid);

  if (paidTotal >= total - 0.05) return 'total_paid';

  const myShare = total / 2;

  if (myPaid > myShare + 0.05) return 'credit';
  if (myPaid >= myShare - 0.05) return 'quota_paid';

  if (paidTotal > 0.05) return 'partial';
  return 'pending';
}

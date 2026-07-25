// src/features/couple/types.ts

export type TimestampLike = number | string;

export type MemberRole = 'owner' | 'guest';
export type CoupleRole = MemberRole;

// Perfil
export interface CoupleProfile {
  uid: string;
  name: string;
  email?: string;
  photoUrl?: string | null;
  avatarIcon?: string;
  salary?: number;
  income?: number;
  lastActiveAt?: string;
  deviceIds?: string[];
  // ❌ TIREI AS 3 LINHAS DAQUI
}

// Pagamentos
export interface MemberPayment {
  id: string;
  memberUid: string;
  role: MemberRole;
  amount: number;
  createdAt: string;
  generatesCredit?: boolean;
  referenceId?: string;
}

// Créditos
export type CoupleCreditReason = 'overpayment' | 'adjustment' | 'manual';

export type CoupleCreditSourceType =
  | 'debt'
  | 'goal'
  | 'settlement'
  | 'settlement-credit'
  | 'manual';

export interface CoupleCredit {
  id: string;
  fromUid: string;
  toUid: string;
  amount: number;
  reason: CoupleCreditReason;
  sourceType: CoupleCreditSourceType;
  sourceId: string;
  status: 'open' | 'used' | 'settled';
  createdAt: string;
  settledAt?: string;
}

// Finance-like
export type FinanceInstallmentStatus = 'paid' | 'pending' | 'late';

export interface FinanceInstallmentLike {
  id: string;
  number: number;
  value: number;
  dueDate: string;
  status: FinanceInstallmentStatus;
  paidAmount?: number;
  payments?: Record<string, number>;
  paidAt?: string;
  paidBy?: 'user1' | 'user2';
  syncStatus?: 'pending' | 'synced' | 'error';
}

// Dívidas
export type CoupleDebtStatus = 'pending' | 'partial' | 'paid';

export type CoupleRecurrence = 'mensal' | 'semanal' | 'anual' | 'unico' | (string & {});

export interface CoupleSimpleInstallment {
  index: number;
  amount: number;
  dueDate?: string;
  paid?: boolean;
}

export interface CoupleDebt {
  id: string;
  name: string;
  amount: number;
  isShared: boolean;
  dueDate?: string;
  status: CoupleDebtStatus;
  payments: MemberPayment[];
  paidAmount: number;
  installments?: CoupleSimpleInstallment[] | FinanceInstallmentLike[];
  createdAt?: string;
  updatedAt?: string;
  linkedPersonalDebtId?: string;

  totalValue?: number;
  installmentsCount?: number;
  installmentValue?: number;
  startDate?: string;
  recurrence?: CoupleRecurrence;
  autoPay?: boolean;
  category?: string;
  installmentStatusMode?: 'finance' | 'couple';
}

// Metas
export type CoupleGoalStatus = 'active' | 'completed' | 'paused';

export interface CoupleGoal {
  id: string;
  name: string;
  targetAmount: number;
  savedAmount: number;
  isShared: boolean;
  contributions: MemberPayment[];
  status: CoupleGoalStatus;
  createdAt: string;
  completedAt?: string;

  currentAmount?: number;
  target?: number;
  deadline?: string;
  completed?: boolean;
  priority?: 'low' | 'medium' | 'high';

  // ✅ COLOQUEI NO LUGAR CERTO AQUI:
  category?: string;
  goalDate?: string;
  monthlyTarget?: number;
}

// Transações
export type CoupleTransactionType =
  | 'payment'
  | 'debt-payment'
  | 'goal-contribution'
  | 'credit-generated'
  | 'credit-used'
  | 'settlement'
  | 'adjustment';

export interface CoupleTransaction {
  id: string;
  type: CoupleTransactionType;
  description: string;
  amount: number;
  paidBy: string;
  beneficiary?: 'shared' | MemberRole;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

// Acertos
export type SettlementStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled';

export interface Settlement {
  id: string;
  amount: number;
  paidBy: string;
  from?: string;
  to?: string;
  description?: string;
  note?: string;
  status: SettlementStatus;
  createdAt: string;
  updatedAt?: string;
}

// Atividade
export interface GroupActivity {
  action: string;
  authorId: string;
  timestamp: TimestampLike;
}

// Grupo
export interface CoupleGroupMeta {
  version: number;
  [k: string]: unknown;
}

export interface CoupleGroup {
  id: string;
  createdAt: string;
  owner: CoupleProfile;
  guest: CoupleProfile | null;
  debts: CoupleDebt[];
  goals: CoupleGoal[];
  transactions: CoupleTransaction[];
  settlements: Settlement[];
  credits?: CoupleCredit[];
  lastActivity?: GroupActivity;
  lastUpdatedBy?: string;
  updatedAt?: string;
  archived?: boolean;
  meta?: CoupleGroupMeta;
}

export default CoupleGroup;
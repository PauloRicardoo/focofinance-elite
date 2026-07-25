// src/core/types/finance.ts
// Definições de Tipos Globais (V15.1 — Financeiro com Suporte a Casal, retro-compatível)
// ⚠️ Este arquivo **não** contém lógica de casal — apenas flags, vínculos e modelos mínimos
// para serialização e compatibilidade entre useFinanceStore <-> features/couple.

/* -------------------------------------------------------------------------- */
/*                                   BÁSICOS                                   */
/* -------------------------------------------------------------------------- */

export type TransactionType = 'income' | 'expense';
export type PeriodType = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type PaymentStatus = 'paid' | 'pending' | 'late';
export type InstallmentStatus = 'paid' | 'pending' | 'late';

/**
 * Legado/local: valores usados historicamente pelo store individual.
 * Conservamos essas unions por compatibilidade.
 */
export type PaidByType = 'user1' | 'user2';
export type PersonId = 'user1' | 'user2';

export type DivisionType = 'equal' | 'proportional' | 'fixed';

/* -------------------------------------------------------------------------- */
/*                      THEME / SOUND (compatibilidade)                       */
/* -------------------------------------------------------------------------- */

export type ThemeId =
  | 'dark'
  | 'light'
  | 'theme-dark'
  | 'theme-light'
  | 'gold'
  | 'carbon'
  | 'minimal'
  | 'cyberpunk'
  | 'arcade'
  | 'galaxy'
  | 'ocean'
  | 'floral'
  | 'nature'
  | 'sunset'
  | 'royal'
  | 'theme-neon';

export type SoundId =
  | 'default'
  | 'classic'
  | 'arcade'
  | 'victory'
  | 'minimal'
  | 'mario'
  | 'zelda'
  | 'futuristic';

/** ✅ LEGADO: alguns arquivos ainda importam SoundPack */
export type SoundPack = SoundId;

/** ✅ LEGADO: constants/themes.ts esperava export "Theme" */
export interface Theme {
  id: ThemeId;
  name: string;
  preview?: string;
  locked?: boolean;
  premium?: boolean;
}

/** ✅ LEGADO: constants/achievements.ts esperava export "Achievement" */
export interface Achievement {
  id: string;
  title: string;
  description: string;
  xpReward?: number;
  icon?: string;
  unlockedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                               APP SETTINGS                                 */
/* -------------------------------------------------------------------------- */

/**
 * Reintroduzido e tipado explicitamente para compatibilidade com useFinanceStore.
 */
export interface AppSettings {
  theme: ThemeId;
  currency: string;
  locale: string;

  soundEnabled: boolean;
  soundPack: SoundId;

  privacyMode: boolean;

  notifyDebts: boolean;
  notifyGoals: boolean;
  notifyScore: boolean;
  notifyPromos: boolean;

  showPromotions: boolean;
  premium: boolean;

  notificationLevel?: 'low' | 'normal' | 'high';
  debtNotifyMode?: 'all' | 'critical';

  quietHoursStart?: string;
  quietHoursEnd?: string;
  muteUntil?: string | null;

  dismissedAlerts: string[];
  visibleTabs: string[];
}

/* -------------------------------------------------------------------------- */
/*                                    USER                                    */
/* -------------------------------------------------------------------------- */

export interface User {
  id: string; // atenção: financeiro usa `id` (não `uid`)
  name: string;

  /** ✅ LEGADO: várias telas/hooks antigos usam user.avatar */
  avatar?: string;

  avatarIcon?: string;
  avatarImage?: string;
  email?: string;

  salary: number;
  salaryDay: number;

  level: number;
  xp: number;

  themesUnlocked: string[];
  soundsUnlocked: string[];
  achievementsUnlocked: string[];

  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/*                              INSTALMENTS / PAY                             */
/* -------------------------------------------------------------------------- */

/**
 * Installment: mantém campos usados historicamente (value) e campos genéricos.
 * - `value` é usado amplamente no código existente.
 * - `amount` é incluído como alias opcional para compatibilidade.
 */
export interface Installment {
  id: string;
  number: number;

  /** valor da parcela (campo primário usado no app) */
  value: number;

  /** alias opcional caso alguma parte do código use 'amount' */
  amount?: number;

  dueDate: string;
  status: InstallmentStatus;

  /** total já pago nessa parcela (soma dos payments) */
  paidAmount?: number;

  /** histórico granular: chave = payer id / role / referência, valor = quantia */
  payments?: Record<string, number>;

  paidAt?: string;
  paidBy?: PaidByType;

  syncStatus?: 'pending' | 'synced' | 'error';
}

/* -------------------------------------------------------------------------- */
/*                      TIPOS MÍNIMOS PARA "CASAL" (SERIALIZAÇÃO)             */
/* -------------------------------------------------------------------------- */

export type MemberRole = 'owner' | 'guest';

/**
 * MemberPayment: modelo mínimo para registrar quem pagou dentro de um grupo.
 * Este tipo é usado tanto no módulo casal quanto como `payments` dentro de Debt/Goal.
 *
 * Mantemos aqui pra evitar dependência circular entre features/couple <-> core.
 */
export interface MemberPayment {
  id: string;
  memberUid: string; // uid do membro (owner/guest)
  role: MemberRole;
  amount: number;
  createdAt: string;

  /** quando é pagamento além da cota (gera crédito) */
  generatesCredit?: boolean;

  /** referência opcional (ex: id da dívida ou meta) */
  referenceId?: string;
}

/**
 * CoupleCredit: modelo mínimo para créditos gerados por overpayment etc.
 * Definido no core apenas como estrutura de dados (serialização); lógica vive em features/couple.
 */
export interface CoupleCredit {
  id: string;
  fromUid: string; // quem tem direito ao crédito
  toUid: string; // quem deve
  amount: number;
  reason: 'overpayment' | 'adjustment' | 'manual';
  sourceType: 'debt' | 'goal' | 'settlement' | (string & {});
  sourceId: string;
  status: 'open' | 'used' | 'settled';
  createdAt: string;
  settledAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                                   DÍVIDA                                   */
/* -------------------------------------------------------------------------- */

export type DebtRecurrence = 'mensal' | 'semanal' | 'anual' | 'unico' | (string & {});

/**
 * Debt: estendido para ser compatível com:
 * - store individual (useFinanceStore)
 * - módulo casal (flags isCouple, vínculos)
 * - histórico de pagamentos (payments) e cached fields (paidAmount, status)
 */
export interface Debt {
  id: string;
  name: string;
  category: string;

  /** Valor total da dívida (campo canonical no financeiro) */
  totalValue: number;

  /** --- campos de compatibilidade --- */
  amount?: number;
  value?: number;

  installmentsCount: number;
  installmentValue: number;

  startDate: string;
  recurrence: DebtRecurrence;
  autoPay: boolean;

  installments: Installment[];

  /* --------------------------- COMPARTILHAMENTO --------------------------- */

  isShared?: boolean;
  divisionType?: DivisionType;
  fixedPercentage?: number;

  /* ------------------------------ CASAL ---------------------------------- */

  isCouple?: boolean;
  coupleGroupId?: string;
  coupleDebtId?: string;

  /** pagamentos na dívida (registro de pagamentos por membro) — cache mínimo */
  payments?: MemberPayment[];

  /** quanto já foi pago (cache) */
  paidAmount?: number;

  /** status global (pending | partial | paid) */
  status?: 'pending' | 'partial' | 'paid';

  createdAt: string;
  updatedAt: string;
}

/* -------------------------------------------------------------------------- */
/*                                   METAS                                    */
/* -------------------------------------------------------------------------- */

export interface SavingsGoal {
  id: string;
  name: string;

  targetAmount: number;

  /** campo principal para compatibilidade com código antigo */
  currentAmount: number;

  /** alias */
  savedAmount?: number;

  deadline?: string;
  isShared?: boolean;

  /* casal */
  isCouple?: boolean;
  coupleGroupId?: string;
  coupleGoalId?: string;

  contributions?: MemberPayment[];

  completed?: boolean;
  priority?: 'low' | 'medium' | 'high';

  createdAt: string;
  updatedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                                  INCOME                                    */
/* -------------------------------------------------------------------------- */

export interface Income {
  id: string;
  name: string;
  description?: string;
  amount: number;
  date: string;
  category: string;

  person?: PersonId;

  createdAt?: string;
  isRecurring?: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                  EXPENSE                                   */
/* -------------------------------------------------------------------------- */

export interface Expense {
  id: string;
  name: string;
  amount: number;
  date: string;
  category: string;

  paidBy?: PaidByType;
  isShared?: boolean;

  isCouple?: boolean;
  coupleGroupId?: string;
  coupleExpenseId?: string;
}

/* -------------------------------------------------------------------------- */
/*                               FIXED EXPENSE                                */
/* -------------------------------------------------------------------------- */

export interface FixedExpense {
  id: string;
  name: string;
  amount: number;
  dueDay: number;
  category: string;

  isActive: boolean;

  isShared?: boolean;
  divisionType?: DivisionType;
  fixedPercentage?: number;

  paymentHistory?: {
    month: string;
    paidBy: PaidByType;
    paidAt: string;
  }[];

  monthPayment?: {
    paid: boolean;
    paidAmount: number;
    paidBy?: PaidByType;
    paidAt?: string;
    date?: string;
    payments?: Record<string, number>;
  };

  syncStatus?: 'synced' | 'pending';
}

/* -------------------------------------------------------------------------- */
/*                             COUPLE MODE (MÍNIMO)                           */
/* -------------------------------------------------------------------------- */

export interface CoupleMode {
  enabled: boolean;
  groupId?: string | null;
}

/* -------------------------------------------------------------------------- */
/*                                 SETTLEMENTS                                */
/* -------------------------------------------------------------------------- */

export interface Settlement {
  id: string;
  amount: number;
  paidBy: string; // uid quem registrou/pagou
  from?: string; // uid
  to?: string; // uid
  description?: string;
  note?: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'cancelled';
  createdAt: string;
  updatedAt?: string;
}

/* -------------------------------------------------------------------------- */
/*                                 PROMOÇÕES                                  */
/* -------------------------------------------------------------------------- */

export interface Promotion {
  id: string;
  title: string;
  description: string;
  link: string;
  icon?: string;
  category?: 'investimento' | 'cartao' | 'emprestimo' | 'outros';
  active: boolean;
}

/* -------------------------------------------------------------------------- */
/*                                CATEGORIAS                                  */
/* -------------------------------------------------------------------------- */

export const DEBT_CATEGORIES: Record<string, string> = {
  outros: 'Outros',
  cartao: 'Cartão de Crédito',
  casa: 'Casa / Aluguel',
  carro: 'Veículo',
  emprestimo: 'Empréstimo',
  educacao: 'Educação',
  saude: 'Saúde',
  lazer: 'Lazer',
  compras: 'Compras',
  banco: 'Taxas Bancárias',
  contas: 'Contas (Luz/Água)',
  eletronicos: 'Eletrônicos',
  personalizada: 'Personalizada'
};

/** ✅ LEGADO: alguns lugares importam DebtCategory */
export type DebtCategory = keyof typeof DEBT_CATEGORIES;

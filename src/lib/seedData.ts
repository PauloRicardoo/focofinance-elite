// FocoFinance - Seed Data (Versão Final Limpa)
// Este arquivo define os dados iniciais. Listas vazias = App inicia zerado.

import { Debt, Income, Expense, FixedExpense, Promotion, PaidByType } from '@/core/types/finance';

// ============ PROMOÇÕES (VAZIO) ============
export const SEED_PROMOTIONS: Omit<Promotion, 'createdAt'>[] = [];

// ============ RENDAS (VAZIO) ============
export const SEED_INCOMES: Omit<Income, 'id' | 'createdAt' | 'updatedAt'>[] = [];

// ============ DÍVIDAS (VAZIO) ============
export const SEED_DEBTS: Omit<Debt, 'id' | 'createdAt' | 'updatedAt' | 'totalValue' | 'installments'>[] = [];

// ============ DESPESAS VARIÁVEIS (VAZIO) ============
export const SEED_EXPENSES: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>[] = [];

// ============ GASTOS FIXOS (VAZIO) ============
export const SEED_FIXED: Omit<FixedExpense, 'id' | 'createdAt' | 'updatedAt' | 'payments'>[] = [];

// ============ FUNÇÕES DE CONTROLE ============

/**
 * Verifica se o processo de inicialização já ocorreu através do localStorage.
 */
export function isFirstRun(): boolean {
  const seeded = localStorage.getItem('focofinance_seeded');
  return seeded !== 'true';
}

/**
 * Bloqueia futuras execuções do Seed.
 */
export function markAsSeeded(): void {
  localStorage.setItem('focofinance_seeded', 'true');
}

/**
 * Reseta a flag de inicialização (Uso em desenvolvimento).
 */
export function resetSeedFlag(): void {
  localStorage.removeItem('focofinance_seeded');
}
// src/core/types/savings.ts
// Tipos para o módulo Guardar Dinheiro - Versão Pro com Alvo de Tempo

export type SavingsCategory = 
  | 'emergencia'
  | 'viagem'
  | 'carro'
  | 'casa'
  | 'eletronico'
  | 'educacao'
  | 'investimento'
  | 'outros';

export interface SavingsDeposit {
  id: string;
  goalId: string;
  amount: number;
  date: string; // YYYY-MM-DD
  note?: string;
  createdAt: string;
  paidBy?: 'user1' | 'user2'; 
}

export interface SavingsGoal {
  id: string;
  name: string;
  description?: string;
  targetAmount: number;
  currentAmount: number;
  monthlyTarget?: number; // Calculado automaticamente: (Alvo - Atual) / Meses Restantes
  goalDate?: string;      // Data final da meta: YYYY-MM-DD
  category: SavingsCategory;
  deposits: SavingsDeposit[];
  isCompleted: boolean;
  isShared?: boolean;
  sharedContributions?: { user1: number; user2: number };
  createdAt: string;
  updatedAt: string;
}

export const SAVINGS_CATEGORIES: Record<SavingsCategory, string> = {
  emergencia: 'Reserva de Emergência',
  viagem: 'Viagem',
  carro: 'Carro',
  casa: 'Casa / Imóvel',
  eletronico: 'Eletrônico',
  educacao: 'Educação',
  investimento: 'Investimento',
  outros: 'Outros',
};

export const SAVINGS_CATEGORY_ICONS: Record<SavingsCategory, string> = {
  emergencia: '🛡️',
  viagem: '✈️',
  carro: '🚗',
  casa: '🏠',
  eletronico: '📱',
  educacao: '📚',
  investimento: '📈',
  outros: '🎯',
};
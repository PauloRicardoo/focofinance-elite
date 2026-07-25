// src/core/store/useSavingsStore.ts

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SavingsGoal, SavingsDeposit } from '@/core/types/savings';
import { generateId } from '@/core/utils/helpers';

interface SavingsStore {
  goals: SavingsGoal[];
  addGoal: (goal: Omit<SavingsGoal, 'id' | 'deposits' | 'currentAmount' | 'isCompleted' | 'createdAt' | 'updatedAt' | 'monthlyTarget'>) => void;
  updateGoal: (id: string, updates: Partial<SavingsGoal>) => void;
  deleteGoal: (id: string) => void;
  addDeposit: (goalId: string, amount: number, note?: string) => void;
  deleteDeposit: (goalId: string, depositId: string) => void;
}

/**
 * ✅ Lógica de Cálculo de Tempo e Sugestão
 * Calcula quanto o usuário deve guardar por mês para atingir o objetivo no prazo.
 */
const calculateMonthlyTarget = (target: number, current: number, dateStr?: string) => {
  if (!dateStr) return 0;
  
  const now = new Date();
  const targetDate = new Date(dateStr);
  
  // Diferença em milissegundos
  const diffInMs = targetDate.getTime() - now.getTime();
  
  // Conversão para meses (média de 30.44 dias por mês)
  // Usamos Math.max(1, ...) para garantir que, se o prazo for este mês, 
  // o cálculo não divida por zero ou negativo.
  const diffInMonths = Math.max(1, Math.ceil(diffInMs / (1000 * 60 * 60 * 24 * 30.44)));

  const remaining = target - current;
  
  // Se já atingiu o valor, a meta mensal é zero.
  return remaining > 0 ? Number((remaining / diffInMonths).toFixed(2)) : 0;
};

export const useSavingsStore = create<SavingsStore>()(
  persist(
    (set, get) => ({
      goals: [],

      addGoal: (goalData) => {
        const now = new Date().toISOString();
        const monthlyTarget = calculateMonthlyTarget(goalData.targetAmount, 0, goalData.goalDate);
        
        const newGoal: SavingsGoal = {
          ...goalData,
          id: generateId(), // Mantendo o padrão de ID seguro
          currentAmount: 0,
          deposits: [],
          monthlyTarget,
          isCompleted: false,
          createdAt: now,
          updatedAt: now,
        };
        set((state) => ({ goals: [...state.goals, newGoal] }));
      },

      updateGoal: (id, updates) => {
        set((state) => ({
          goals: state.goals.map((g) => {
            if (g.id !== id) return g;
            
            // Mescla os dados atuais com as atualizações
            const updated = { 
              ...g, 
              ...updates, 
              updatedAt: new Date().toISOString() 
            };
            
            // Recalcula o alvo mensal com base nos novos dados (valor ou data)
            updated.monthlyTarget = calculateMonthlyTarget(
              updated.targetAmount, 
              updated.currentAmount, 
              updated.goalDate
            );
            
            return updated;
          }),
        }));
      },

      deleteGoal: (id) => {
        set((state) => ({ goals: state.goals.filter((g) => g.id !== id) }));
      },

      addDeposit: (goalId, amount, note) => {
        set((state) => {
          const goalIndex = state.goals.findIndex((g) => g.id === goalId);
          if (goalIndex === -1) return state;

          const goal = state.goals[goalIndex];
          const newDeposit: SavingsDeposit = {
            id: generateId(),
            goalId,
            amount,
            date: new Date().toISOString().split('T')[0],
            note,
            createdAt: new Date().toISOString(),
          };

          const newCurrentAmount = goal.currentAmount + amount;
          const isCompleted = newCurrentAmount >= goal.targetAmount;
          
          const updatedGoal: SavingsGoal = {
            ...goal,
            currentAmount: newCurrentAmount,
            deposits: [...goal.deposits, newDeposit],
            isCompleted,
            updatedAt: new Date().toISOString(),
          };

          // ✅ Recalcula a meta mensal sugerida após o depósito
          // Isso ajuda o usuário a ver que o esforço extra diminuiu a "parcela" do sonho
          updatedGoal.monthlyTarget = calculateMonthlyTarget(
            updatedGoal.targetAmount, 
            updatedGoal.currentAmount, 
            updatedGoal.goalDate
          );

          const newGoals = [...state.goals];
          newGoals[goalIndex] = updatedGoal;
          return { goals: newGoals };
        });
      },

      deleteDeposit: (goalId, depositId) => {
        set((state) => {
          const goalIndex = state.goals.findIndex((g) => g.id === goalId);
          if (goalIndex === -1) return state;

          const goal = state.goals[goalIndex];
          const deposit = goal.deposits.find((d) => d.id === depositId);
          if (!deposit) return state;

          const newCurrentAmount = goal.currentAmount - deposit.amount;
          
          const updatedGoal: SavingsGoal = {
            ...goal,
            currentAmount: Math.max(0, newCurrentAmount),
            deposits: goal.deposits.filter((d) => d.id !== depositId),
            isCompleted: false, // Ao remover dinheiro, a meta deixa de estar concluída
            updatedAt: new Date().toISOString(),
          };

          // ✅ Recalcula a meta mensal (que agora deve aumentar, já que removeu dinheiro)
          updatedGoal.monthlyTarget = calculateMonthlyTarget(
            updatedGoal.targetAmount, 
            updatedGoal.currentAmount, 
            updatedGoal.goalDate
          );

          const newGoals = [...state.goals];
          newGoals[goalIndex] = updatedGoal;
          return { goals: newGoals };
        });
      },
    }),
    { name: 'focofinance_savings' }
  )
);
  // FocoFinance - Auto Seed Hook (V11.1 - Final Fix)
  // Popula o banco com dados de demonstração sem violar os tipos

  import { useEffect, useState } from 'react';
  import { useFinanceStore } from '@/core/store/useFinanceStore';
  import { generateId } from '@/core/utils/helpers';
  import { 
    SEED_INCOMES, 
    SEED_DEBTS, 
    SEED_EXPENSES, 
    SEED_FIXED,
    isFirstRun, 
    markAsSeeded 
  } from '@/lib/seedData';
  import { initDB } from '@/lib/indexedDB';
  import { toast } from 'sonner';

  export function useAutoSeed() {
    const [isLoading, setIsLoading] = useState(true);
    const [isSeeded, setIsSeeded] = useState(false);
    
    // Usamos 'as any' aqui para garantir acesso a todas as funções, 
    // mesmo que a interface FinanceStore não tenha sido regenerada ainda.
    const store = useFinanceStore() as any;

    useEffect(() => {
      async function initialize() {
        try {
          // Inicializa Banco Local (IndexedDB)
          await initDB();

          // Verifica se precisa rodar o Seed
          if (isFirstRun()) {
            console.log('🌱 Primeira execução detectada - Inserindo dados...');
            
            // Pequeno delay para garantir que a Store hidratou
            await new Promise(resolve => setTimeout(resolve, 100));

            // 1. Inserir Rendas (Income aceita createdAt)
            SEED_INCOMES.forEach(item => {
              store.addIncome({
                ...item,
                id: generateId(),
                createdAt: new Date().toISOString()
              });
            });

            // 2. Inserir Dívidas (Debt aceita createdAt/updatedAt)
            SEED_DEBTS.forEach(item => {
              store.addDebt({
                ...item,
                id: generateId(),
                // Calcula o total se não vier (InstallmentValue * Count)
                totalValue: (item.installmentValue || 0) * (item.installmentsCount || 1),
                installments: [], // A store vai gerar as parcelas
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString()
              });
            });

            // 3. Inserir Gastos Variáveis
            // 🔥 CORREÇÃO: Removemos createdAt (não existe no tipo Expense)
            SEED_EXPENSES.forEach(item => {
              store.addExpense({
                ...item,
                id: generateId()
              });
            });

            // 4. Inserir Gastos Fixos
            // 🔥 CORREÇÃO: Removemos createdAt/updatedAt (não existem no tipo FixedExpense)
            SEED_FIXED.forEach(item => {
              store.addFixedExpense({
                ...item,
                id: generateId(),
                monthPayment: { paid: false, paidAmount: 0 }
              });
            });

            // Finalização
            markAsSeeded();
            
            // 🔥 CORREÇÃO: Chamada segura da função
            if (store.checkAndUnlockAchievements) {
              store.checkAndUnlockAchievements();
            }
            
            setIsSeeded(true);
            
            toast.success('Dados de demonstração carregados!', {
              description: 'Bem-vindo ao FocoFinance.'
            });

            console.log('✅ Seed concluído com sucesso');
            
            // Recarrega para exibir os dados novos nos gráficos
            setTimeout(() => window.location.reload(), 1500);
            
          } else {
            setIsSeeded(true);
          }
        } catch (error) {
          console.error('Falha na inicialização:', error);
        } finally {
          setIsLoading(false);
        }
      }

      initialize();
    }, []); // Executa apenas uma vez

    return { isLoading, isSeeded };
  }
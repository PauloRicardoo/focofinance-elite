// src/hooks/useAchievementEngine.ts
import { useEffect, useRef } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { MASTER_ACHIEVEMENTS } from '@/core/constants/achievements';
import { toast } from 'sonner';
import { playSound } from '@/lib/sounds';

export function useAchievementEngine() {
  const { user, debts, incomes, addXP, unlockTheme, updateUser } = useFinanceStore();
  
  // ✅ 1. Sincroniza o Ref com o que já está na store para evitar repetições
  const processedAchievements = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!user?.achievementsUnlocked) return;
    
    // Alinha o Ref com a realidade da Store
    user.achievementsUnlocked.forEach(id => processedAchievements.current.add(id));

    const newlyAchieved: any[] = [];

    const checkRequirements = () => {
      MASTER_ACHIEVEMENTS.forEach(achievement => {
        // Se já existe no Ref, o usuário já ganhou. PULA.
        if (processedAchievements.current.has(achievement.id)) return;

        let currentProgress = 0;
        const req = achievement.requirement;

        switch (req.type) {
          case 'level_reached':
            currentProgress = user.level || 0;
            break;
          case 'incomes_count':
            currentProgress = incomes?.length || 0;
            break;
          case 'debt_created':
            currentProgress = debts?.length || 0;
            break;
          case 'installment_paid':
            currentProgress = debts?.reduce((acc, d) => 
              acc + (d.installments?.filter(i => i.status === 'paid').length || 0), 0) || 0;
            break;
          case 'debt_cleared':
            currentProgress = debts?.filter(d => 
              d.installments?.length > 0 && d.installments?.every(i => i.status === 'paid')).length || 0;
            break;
          default:
            currentProgress = 0;
        }

        // Só processa se atingiu o valor E NÃO ESTAVA no Ref
        if (currentProgress >= req.value && req.value > 0) {
          newlyAchieved.push(achievement);
          processedAchievements.current.add(achievement.id);
        }
      });

      if (newlyAchieved.length > 0) {
        // Atualiza a lista de IDs na Store de uma vez só para evitar loops
        const updatedList = [...user.achievementsUnlocked, ...newlyAchieved.map(a => a.id)];
        
        // Remove duplicatas por segurança
        const uniqueList = Array.from(new Set(updatedList));
        
        updateUser({ achievementsUnlocked: uniqueList });

        newlyAchieved.forEach((ach, index) => {
          grantAchievement(ach, index);
        });
      }
    };

    const grantAchievement = (achievement: any, index: number) => {
      // Adiciona recompensas
      addXP(achievement.xpReward);
      if (achievement.unlocksTheme) unlockTheme(achievement.unlocksTheme);

      // Feedback visual com delay para não encavalar
      setTimeout(() => {
        try { playSound('success'); } catch (e) {}

        toast.success(`CONQUISTA: ${achievement.name}`, {
          description: `${achievement.icon} ${achievement.description} (+${achievement.xpReward} XP)`,
          duration: 5000,
          position: 'top-center',
        });
      }, index * 2500); 
    };

    checkRequirements();
    // ✅ REMOVEMOS updateUser e addXP das dependências para quebrar o loop infinito
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.level, debts?.length, incomes?.length]); 
}
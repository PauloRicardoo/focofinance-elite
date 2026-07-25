// src/core/store/slices/userSlice.ts
import { StateCreator } from 'zustand';
// Usamos 'any' no genérico para evitar importação circular, mas mantemos a tipagem local
import { User, AppSettings } from '../../types/finance';
import { calculateLevel, generateId, validateImportData } from '../../utils/helpers';
import { MASTER_ACHIEVEMENTS } from '../../constants/achievements';

export interface UserSlice {
  user: User;
  settings: AppSettings;
  achievements: any[];

  updateUser: (updates: Partial<User>) => void;
  addXp: (amount: number) => void;
  updateSettings: (updates: Partial<AppSettings>) => void;
  setTheme: (theme: any) => void;

  checkAndUnlockAchievements: () => string[];
  unlockAchievement: (id: string) => void;

  exportData: () => string;
  importData: (json: string) => boolean;
  clearAllData: () => void;
}

export const createUserSlice: StateCreator<any, [["zustand/persist", unknown]], [], UserSlice> = (set, get) => ({
  user: {
    id: generateId(),
    name: 'Usuário',
    avatar: '',
    xp: 0,
    level: 1,
    salary: 0,
    salaryDay: 5,
    achievementsUnlocked: [],
    themesUnlocked: ['theme-dark', 'theme-light', 'theme-neon', 'cyberpunk', 'gold'],
    soundsUnlocked: ['default', 'mario', 'zelda'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  settings: {
    theme: 'theme-dark',
    soundEnabled: true,
    soundPack: 'default',
    currency: 'BRL',
    locale: 'pt-BR',
    showPromotions: true,
    premium: false,
    notifyDebts: true,
    notifyGoals: true,
    notifyScore: true,
    notifyPromos: true,
    privacyMode: false,
    dismissedAlerts: [],
    visibleTabs: ['home', 'debts', 'extract'],
  },
  achievements: MASTER_ACHIEVEMENTS,

  updateUser: (updates) => set((state: any) => ({
    user: { ...state.user, ...updates, updatedAt: new Date().toISOString() }
  })),

  addXp: (amount) => {
    const state = get();
    const currentXp = Number(state.user.xp) || 0;
    const currentLevel = Number(state.user.level) || 1;

    const newXp = currentXp + Number(amount || 0);
    const newLevel = calculateLevel(newXp);

    set((s: any) => ({
      user: {
        ...s.user,
        xp: newXp,
        level: newLevel,
        updatedAt: new Date().toISOString()
      }
    }));

    // Se subiu de nível, tenta tocar som
    if (newLevel > currentLevel && state.settings?.soundEnabled) {
      try {
        const audio = new Audio('/sounds/levelup.mp3');
        audio.volume = 0.5;
        audio.play().catch(() => {});
      } catch (e) {}
    }

    // Re-checa conquistas (se houver função global)
    get().checkAndUnlockAchievements?.();
  },

  updateSettings: (updates) => set((state: any) => ({
    settings: { ...state.settings, ...updates }
  })),

  setTheme: (theme) => {
    set((state: any) => ({ settings: { ...state.settings, theme } }));
    const root = document.documentElement;
    root.className = '';
    root.classList.add('dark');
    root.classList.add(theme);
  },

  checkAndUnlockAchievements: () => {
    const state = get();
    const newlyUnlocked: string[] = [];

    (state.achievements || []).forEach((ach: any) => {
      if (state.user.achievementsUnlocked?.includes(ach.id)) return;
      if (!ach.requirement) return;

      const { type, value } = ach.requirement;
      let met = false;

      if (type === 'level_reached') met = (Number(state.user.level) || 0) >= value;
      if (type === 'debts_count') met = (state.debts || []).length >= value;
      if (type === 'incomes_count') met = (state.incomes || []).length >= value;

      if (type === 'installment_paid') {
        const paid = (state.debts || []).reduce((acc: number, d: any) =>
          acc + ((d.installments || []).filter((i: any) => i.status === 'paid').length), 0);
        met = paid >= value;
      }

      if (type === 'debt_cleared') {
        const cleared = (state.debts || []).filter((d: any) =>
          d.installments && d.installments.every((i: any) => i.status === 'paid')).length;
        met = cleared >= value;
      }

      if (met) {
        get().unlockAchievement(ach.id);
        newlyUnlocked.push(ach.id);
      }
    });

    return newlyUnlocked;
  },

  unlockAchievement: (id) => {
    const state = get();
    if (state.user.achievementsUnlocked?.includes(id)) return;

    const achievement = (state.achievements || []).find((a: any) => a.id === id);
    if (!achievement) return;

    const rewardXp = Number(achievement.xpReward || 0);
    const newXp = Number(state.user.xp || 0) + rewardXp;
    const newLevel = calculateLevel(newXp);

    let newThemes = Array.isArray(state.user.themesUnlocked) ? [...state.user.themesUnlocked] : [];
    if (achievement.unlocksTheme && !newThemes.includes(achievement.unlocksTheme)) {
      newThemes.push(achievement.unlocksTheme);
    }

    set((s: any) => ({
      user: {
        ...s.user,
        xp: newXp,
        level: newLevel,
        achievementsUnlocked: [...(s.user.achievementsUnlocked || []), id],
        themesUnlocked: newThemes,
        updatedAt: new Date().toISOString()
      }
    }));

    if (state.settings?.soundEnabled) {
      try { new Audio('/sounds/success.mp3').play().catch(() => {}); } catch (e) {}
    }
  },

  exportData: () => JSON.stringify({ exportedAt: new Date().toISOString(), version: '3.0', data: get() }, null, 2),

  importData: (json) => {
    try {
      const data = JSON.parse(json);
      if (!validateImportData(data)) return false;
      // Importa de forma segura: apenas chaves esperadas (user, settings, debts/incomes etc podem vir juntos)
      // Se o JSON já for o estado completo, aplicamos parcialmente para evitar sobrescrever coisas do runtime
      const safeState: any = {};
      if (data.user) safeState.user = data.user;
      if (data.settings) safeState.settings = data.settings;
      if (data.achievements) safeState.achievements = data.achievements;

      set((s: any) => ({ ...s, ...safeState }));
      return true;
    } catch {
      return false;
    }
  },

  clearAllData: () => {
    localStorage.removeItem('focofinance_data');
    // Mantemos reload para garantir limpeza de persist
    window.location.reload();
  }
});

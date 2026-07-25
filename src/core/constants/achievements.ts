// src/core/constants/achievements.ts

/**
 * Catálogo mestre de conquistas (UI/Design + regras).
 * Este arquivo NÃO depende do finance.ts para evitar quebra por refactor.
 */

export type AchievementRequirementType =
  | 'manual'
  | 'debt_created'
  | 'incomes_count'
  | 'level_reached'
  | 'installment_paid'
  | 'perfect_month'
  | 'debt_cleared'
  | 'savings_milestone'
  | 'debts_count';

export type AchievementCategory = 'geral' | 'dividas' | 'economia' | 'casal' | 'extras';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string; // emoji ou id
  xpReward: number;
  requirement: { type: AchievementRequirementType; value: number };
  category: AchievementCategory;

  // opcional: desbloqueios
  unlocksTheme?: string;
  unlocksSound?: string;
}

export const MASTER_ACHIEVEMENTS: Achievement[] = [
  // ==========================================
  // 🚀 INÍCIO RÁPIDO
  // ==========================================
  {
    id: 'first_login',
    name: 'Bem-vindo a bordo',
    description: 'Criou sua conta e acessou o app.',
    icon: '🚀',
    xpReward: 50,
    requirement: { type: 'manual', value: 1 },
    category: 'geral'
  },
  {
    id: 'first_debt',
    name: 'Realidade',
    description: 'Cadastrou a primeira dívida para organizar.',
    icon: '📝',
    xpReward: 30,
    requirement: { type: 'debt_created', value: 1 },
    category: 'geral'
  },
  {
    id: 'first_income',
    name: 'Fazendo Dinheiro',
    description: 'Cadastrou a primeira fonte de renda.',
    icon: '💸',
    xpReward: 30,
    requirement: { type: 'incomes_count', value: 1 },
    category: 'geral'
  },
  {
    id: 'income_3',
    name: 'Renda Diversificada',
    description: 'Cadastrou 3 fontes de renda diferentes.',
    icon: '🌳',
    xpReward: 100,
    requirement: { type: 'incomes_count', value: 3 },
    category: 'geral'
  },

  // ==========================================
  // ⭐ NÍVEIS
  // ==========================================
  {
    id: 'level_2',
    name: 'Primeiros Passos',
    description: 'Alcançou o Nível 2.',
    icon: '👣',
    xpReward: 50,
    requirement: { type: 'level_reached', value: 2 },
    category: 'extras'
  },
  {
    id: 'level_5',
    name: 'Aprendiz Focado',
    description: 'Alcançou o Nível 5.',
    icon: '👶',
    xpReward: 100,
    requirement: { type: 'level_reached', value: 5 },
    category: 'extras'
  },
  {
    id: 'level_10',
    name: 'Organizado',
    description: 'Alcançou o Nível 10.',
    icon: '😎',
    xpReward: 200,
    unlocksTheme: 'ocean',
    requirement: { type: 'level_reached', value: 10 },
    category: 'extras'
  },
  {
    id: 'level_15',
    name: 'Estrategista',
    description: 'Alcançou o Nível 15.',
    icon: '♟️',
    xpReward: 300,
    requirement: { type: 'level_reached', value: 15 },
    category: 'extras'
  },
  {
    id: 'level_20',
    name: 'Planejador Sênior',
    description: 'Alcançou o Nível 20.',
    icon: '🧠',
    xpReward: 500,
    requirement: { type: 'level_reached', value: 20 },
    category: 'extras'
  },
  {
    id: 'level_30',
    name: 'Mestre das Finanças',
    description: 'Alcançou o Nível 30.',
    icon: '🧙‍♂️',
    xpReward: 1000,
    unlocksTheme: 'cyberpunk',
    requirement: { type: 'level_reached', value: 30 },
    category: 'extras'
  },
  {
    id: 'level_40',
    name: 'Guru',
    description: 'Alcançou o Nível 40.',
    icon: '🧘',
    xpReward: 1500,
    requirement: { type: 'level_reached', value: 40 },
    category: 'extras'
  },
  {
    id: 'level_50',
    name: 'Lenda Viva',
    description: 'Alcançou o Nível 50.',
    icon: '👑',
    xpReward: 2000,
    unlocksTheme: 'gold',
    requirement: { type: 'level_reached', value: 50 },
    category: 'extras'
  },
  {
    id: 'level_100',
    name: 'Deus das Finanças',
    description: 'Nível 100. O topo do mundo.',
    icon: '⚡',
    xpReward: 5000,
    unlocksTheme: 'arcade',
    requirement: { type: 'level_reached', value: 100 },
    category: 'extras'
  },

  // ==========================================
  // 💳 PAGAMENTOS
  // ==========================================
  {
    id: 'pay_1',
    name: 'Primeiro Boleto',
    description: 'Pagou a primeira parcela de uma dívida.',
    icon: '✅',
    xpReward: 20,
    requirement: { type: 'installment_paid', value: 1 },
    category: 'dividas'
  },
  {
    id: 'pay_5',
    name: 'Pegando o Ritmo',
    description: 'Pagou 5 parcelas no total.',
    icon: '🖐️',
    xpReward: 50,
    requirement: { type: 'installment_paid', value: 5 },
    category: 'dividas'
  },
  {
    id: 'pay_10',
    name: 'Pagador Serial',
    description: 'Pagou 10 parcelas no total.',
    icon: '🏃',
    xpReward: 100,
    requirement: { type: 'installment_paid', value: 10 },
    category: 'dividas'
  },
  {
    id: 'pay_25',
    name: 'Máquina de Pagar',
    description: 'Pagou 25 parcelas no total.',
    icon: '🤖',
    xpReward: 250,
    requirement: { type: 'installment_paid', value: 25 },
    category: 'dividas'
  },
  {
    id: 'pay_50',
    name: 'Destruidor de Dívidas',
    description: 'Pagou 50 parcelas no total.',
    icon: '🔥',
    xpReward: 500,
    requirement: { type: 'installment_paid', value: 50 },
    category: 'dividas'
  },
  {
    id: 'pay_100',
    name: 'Centenário',
    description: 'Pagou 100 parcelas no total. Incrível!',
    icon: '💯',
    xpReward: 1000,
    requirement: { type: 'installment_paid', value: 100 },
    category: 'dividas'
  },

  // ==========================================
  // 🗓️ DISCIPLINA
  // ==========================================
  {
    id: 'pay_streak_1',
    name: 'Mês Perfeito',
    description: 'Um mês inteiro sem atrasar nada.',
    icon: '📅',
    xpReward: 50,
    requirement: { type: 'perfect_month', value: 1 },
    category: 'dividas'
  },
  {
    id: 'pay_streak_3',
    name: 'Trimestre de Ouro',
    description: '3 meses seguidos em dia.',
    icon: '🥉',
    xpReward: 150,
    requirement: { type: 'perfect_month', value: 3 },
    category: 'dividas'
  },
  {
    id: 'pay_streak_6',
    name: 'Semestre Impecável',
    description: '6 meses seguidos em dia.',
    icon: '🥈',
    xpReward: 400,
    requirement: { type: 'perfect_month', value: 6 },
    category: 'dividas'
  },
  {
    id: 'pay_streak_12',
    name: 'Relógio Suíço',
    description: 'Um ano inteiro (12 meses) sem atrasos.',
    icon: '🥇',
    xpReward: 1000,
    requirement: { type: 'perfect_month', value: 12 },
    category: 'dividas'
  },
  {
    id: 'pay_streak_24',
    name: 'Lenda da Pontualidade',
    description: 'Dois anos (24 meses) de perfeição.',
    icon: '🏆',
    xpReward: 2500,
    requirement: { type: 'perfect_month', value: 24 },
    category: 'dividas'
  },

  // ==========================================
  // 🕊️ LIBERDADE
  // ==========================================
  {
    id: 'debt_free_1',
    name: 'Uma a Menos',
    description: 'Quitou totalmente a primeira dívida.',
    icon: '🕊️',
    xpReward: 100,
    requirement: { type: 'debt_cleared', value: 1 },
    category: 'dividas'
  },
  {
    id: 'debt_free_3',
    name: 'Aliviado',
    description: 'Quitou 3 dívidas completamente.',
    icon: '🍃',
    xpReward: 300,
    requirement: { type: 'debt_cleared', value: 3 },
    category: 'dividas'
  },
  {
    id: 'debt_free_5',
    name: 'Limpando a Casa',
    description: 'Quitou 5 dívidas completamente.',
    icon: '🧹',
    xpReward: 600,
    requirement: { type: 'debt_cleared', value: 5 },
    category: 'dividas'
  },
  {
    id: 'debt_free_10',
    name: 'Livre, Leve e Solto',
    description: 'Quitou 10 dívidas. Liberdade cantou!',
    icon: '🦅',
    xpReward: 1200,
    requirement: { type: 'debt_cleared', value: 10 },
    category: 'dividas'
  },

  // ==========================================
  // 💰 ECONOMIA & RIQUEZA
  // ==========================================
  {
    id: 'save_50',
    name: 'Começando Pequeno',
    description: 'Guardou os primeiros R$ 50,00.',
    icon: '🪙',
    xpReward: 20,
    requirement: { type: 'savings_milestone', value: 50 },
    category: 'economia'
  },
  {
    id: 'save_100',
    name: 'Cofrinho',
    description: 'Guardou R$ 100,00.',
    icon: '🐖',
    xpReward: 50,
    requirement: { type: 'savings_milestone', value: 100 },
    category: 'economia'
  },
  {
    id: 'save_500',
    name: 'Reserva Inicial',
    description: 'Acumulou R$ 500,00.',
    icon: '🏦',
    xpReward: 100,
    requirement: { type: 'savings_milestone', value: 500 },
    category: 'economia'
  },
  {
    id: 'save_1000',
    name: 'Segurança Básica',
    description: 'Acumulou R$ 1.000,00.',
    icon: '🛡️',
    xpReward: 200,
    requirement: { type: 'savings_milestone', value: 1000 },
    category: 'economia'
  },
  {
    id: 'save_2500',
    name: 'Foco no Futuro',
    description: 'Acumulou R$ 2.500,00.',
    icon: '🔭',
    xpReward: 350,
    requirement: { type: 'savings_milestone', value: 2500 },
    category: 'economia'
  },
  {
    id: 'save_5000',
    name: 'Fundo de Emergência',
    description: 'Acumulou R$ 5.000,00.',
    icon: '🚑',
    xpReward: 500,
    requirement: { type: 'savings_milestone', value: 5000 },
    category: 'economia'
  },
  {
    id: 'save_10000',
    name: 'Investidor Júnior',
    description: 'Acumulou R$ 10.000,00.',
    icon: '💼',
    xpReward: 1000,
    requirement: { type: 'savings_milestone', value: 10000 },
    category: 'economia'
  },
  {
    id: 'save_25000',
    name: 'Carteira Robusta',
    description: 'Acumulou R$ 25.000,00.',
    icon: '👜',
    xpReward: 1500,
    requirement: { type: 'savings_milestone', value: 25000 },
    category: 'economia'
  },
  {
    id: 'save_50000',
    name: 'Investidor Pleno',
    description: 'Acumulou R$ 50.000,00.',
    icon: '📈',
    xpReward: 2500,
    requirement: { type: 'savings_milestone', value: 50000 },
    category: 'economia'
  },
  {
    id: 'save_100000',
    name: 'Clube dos 100k',
    description: 'Acumulou R$ 100.000,00. Um marco histórico!',
    icon: '💎',
    xpReward: 5000,
    requirement: { type: 'savings_milestone', value: 100000 },
    category: 'economia'
  },
  {
    id: 'save_1000000',
    name: 'O Primeiro Milhão',
    description: 'Acumulou R$ 1.000.000,00. Você zerou a vida.',
    icon: '🚀',
    xpReward: 10000,
    unlocksTheme: 'gold',
    requirement: { type: 'savings_milestone', value: 1000000 },
    category: 'economia'
  },

  // ==========================================
  // ❤️ SOCIAL & EXTRAS
  // ==========================================
  {
    id: 'couple_active',
    name: 'Dupla Dinâmica',
    description: 'Ativou o Modo Casal.',
    icon: '👩‍❤️‍👨',
    xpReward: 100,
    requirement: { type: 'manual', value: 1 },
    category: 'casal'
  },
  {
    id: 'theme_changer',
    name: 'Estilista',
    description: 'Personalizou o tema do aplicativo.',
    icon: '🎨',
    xpReward: 20,
    requirement: { type: 'manual', value: 1 },
    category: 'extras'
  },
  {
    id: 'debts_count_5',
    name: 'Malabarista',
    description: 'Gerenciando 5 dívidas ativas simultaneamente.',
    icon: '🤹',
    xpReward: 50,
    requirement: { type: 'debts_count', value: 5 },
    category: 'geral'
  },
  {
    id: 'debts_count_10',
    name: 'Gerente de Crise',
    description: 'Gerenciando 10 dívidas ativas. Força!',
    icon: '🏗️',
    xpReward: 150,
    requirement: { type: 'debts_count', value: 10 },
    category: 'geral'
  }
];

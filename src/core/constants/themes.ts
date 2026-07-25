// src/core/utils/themes.ts
// ============================================================================
// MOTOR DE TEMAS V23.0 — EDIÇÃO ELITE (DENSIDADE TOTAL + CONTRASTE REFORÇADO)
// FOCO: RESOLVER O APAGÃO VISUAL NOS TEXTOS E ÍCONES
// ============================================================================

import { ThemeId } from '@/core/types/finance';

export type ThemeDef = {
  id: ThemeId;
  name: string;
  description: string;
  preview: string;
  bgImage?: string;
  isPremium?: boolean;
};

export type SoundPackId = 'classic' | 'arcade' | 'victory' | 'minimal' | 'default';

export type SoundPackDef = {
  id: SoundPackId;
  name: string;
  description: string;
  isPremium: boolean;
  folder: string;
  files: {
    click: string;
    success: string;
    error: string;
    levelUp: string;
    delete: string;
  };
};

export const THEMES: ThemeDef[] = [
  // --- BÁSICOS ---
  {
    id: 'dark',
    name: 'Noite (Padrão)',
    description: 'Fundo escuro clean para foco total.',
    preview: '#0f172a',
    bgImage: '',
    isPremium: false
  },
  {
    id: 'light',
    name: 'Dia (Claro)',
    description: 'Visual branco e minimalista.',
    preview: '#f8fafc',
    bgImage: '',
    isPremium: false
  },

  // --- PREMIUM TEXTURAS ---
  {
    id: 'gold',
    name: 'Gold Luxury',
    description: 'Exclusividade em tons dourados.',
    preview: '#422006',
    bgImage: '/img/backgrounds/gold-texture.jpg',
    isPremium: false
  },
  {
    id: 'carbon',
    name: 'Carbon Sport',
    description: 'Fibra de carbono e velocidade.',
    preview: '#171717',
    bgImage: '/img/backgrounds/carbon-fiber.jpg',
    isPremium: false
  },
  {
    id: 'minimal',
    name: 'Geometric',
    description: 'Formas abstratas e modernas.',
    preview: '#52525b',
    bgImage: '/img/backgrounds/minimal-geo.jpg',
    isPremium: false
  },

  // --- VIBRANTES & TEMÁTICOS ---
  {
    id: 'cyberpunk',
    name: 'Neon City',
    description: 'Luzes de neon futuristas.',
    preview: '#09090b',
    bgImage: '/img/backgrounds/cyber-bg.jpg',
    isPremium: false
  },
  {
    id: 'arcade',
    name: 'Retro Gamer',
    description: 'Pixel art nostalgia 8-bit.',
    preview: '#2e1065',
    bgImage: '/img/backgrounds/arcade-pixels.jpg',
    isPremium: false
  },
  {
    id: 'galaxy',
    name: 'Deep Space',
    description: 'A imensidão do universo.',
    preview: '#312e81',
    bgImage: '/img/backgrounds/galaxy-space.jpg',
    isPremium: false
  },

  // --- NATUREZA & CALMA ---
  {
    id: 'ocean',
    name: 'Deep Ocean',
    description: 'Profundezas do mar azul.',
    preview: '#082f49',
    bgImage: '/img/backgrounds/ocean-depth.jpg',
    isPremium: false
  },
  {
    id: 'floral',
    name: 'Floral Pink',
    description: 'Toque delicado e floral.',
    preview: '#fce7f3',
    bgImage: '/img/backgrounds/floral-bg.jpg',
    isPremium: false
  },
  {
    id: 'nature',
    name: 'Forest Zen',
    description: 'Verde escuro e natureza.',
    preview: '#14532d',
    bgImage: '/img/backgrounds/forest-mist.jpg',
    isPremium: false
  },
  {
    id: 'sunset',
    name: 'Sunset Vibe',
    description: 'Gradiente de fim de tarde.',
    preview: '#c026d3',
    bgImage: '/img/backgrounds/sunset-vibe.jpg',
    isPremium: false
  }
];

export const SOUND_PACKS: SoundPackDef[] = [
  {
    id: 'classic',
    name: 'App Clássico',
    description: 'Sons suaves de sistema.',
    isPremium: false,
    folder: 'classic',
    files: {
      click: 'click.mp3',
      success: 'success.mp3',
      error: 'error.mp3',
      levelUp: 'levelup.mp3',
      delete: 'delete.mp3'
    }
  },
  {
    id: 'arcade',
    name: 'Arcade 8-Bit',
    description: 'Efeitos retrô de jogos.',
    isPremium: false,
    folder: 'arcade',
    files: {
      click: 'click.mp3',
      success: 'success.mp3',
      error: 'error.mp3',
      levelUp: 'levelup.mp3',
      delete: 'delete.mp3'
    }
  },
  {
    id: 'victory',
    name: 'Épico RPG',
    description: 'Sons de orquestra.',
    isPremium: false,
    folder: 'victory',
    files: {
      click: 'click.mp3',
      success: 'success.mp3',
      error: 'error.mp3',
      levelUp: 'levelup.mp3',
      delete: 'delete.mp3'
    }
  },
  {
    id: 'minimal',
    name: 'Tech Futuro',
    description: 'Sons digitais rápidos.',
    isPremium: false,
    folder: 'minimal',
    files: {
      click: 'click.mp3',
      success: 'success.mp3',
      error: 'error.mp3',
      levelUp: 'levelup.mp3',
      delete: 'delete.mp3'
    }
  }
];

export const getThemeColors = (themeId: ThemeId): Record<string, string> => {
  const isLight = themeId.includes('light') || themeId === 'floral';

  if (isLight) {
    return {
      background: '0 0% 100%',
      foreground: '240 10% 3.9%',
      primary: '240 5.9% 10%',
      'primary-foreground': '0 0% 98%',
      secondary: '240 4.8% 95.9%',
      'secondary-foreground': '240 5.9% 10%',
      muted: '240 4.8% 95.9%',
      // ✅ SOLDAGEM: Escurecido para 25% (Antes 46.1%) para máxima leitura no branco
      'muted-foreground': '240 5.9% 25%', 
      accent: '240 4.8% 95.9%',
      'accent-foreground': '240 5.9% 10%',
      destructive: '0 84.2% 60.2%',
      'destructive-foreground': '0 0% 98%',
      border: '240 5.9% 90%',
      input: '240 5.9% 90%',
      ring: '240 10% 3.9%'
    };
  }

  // Dark Default
  return {
    background: '240 10% 3.9%',
    foreground: '0 0% 98%',
    primary: '263.4 70% 50.4%',
    'primary-foreground': '210 40% 98%',
    secondary: '240 3.7% 15.9%',
    'secondary-foreground': '0 0% 98%',
    muted: '240 3.7% 15.9%',
    // ✅ SOLDAGEM: Clareado para 85% (Antes 64.9%) para brilhar no fundo escuro
    'muted-foreground': '240 5% 85%', 
    accent: '240 3.7% 15.9%',
    'accent-foreground': '0 0% 98%',
    destructive: '0 62.8% 30.6%',
    'destructive-foreground': '0 0% 98%',
    border: '240 3.7% 15.9%',
    input: '240 3.7% 15.9%',
    ring: '240 4.9% 83.9%'
  };
};
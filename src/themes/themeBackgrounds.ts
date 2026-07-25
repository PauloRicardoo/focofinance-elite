// FocoFinance - Theme Backgrounds
// Background patterns and images for each theme

export interface ThemeBackground {
  id: string;
  name: string;
  background: string;
  pattern?: string;
}

export const THEME_BACKGROUNDS: Record<string, ThemeBackground> = {
  light: {
    id: 'light',
    name: 'Padrão Claro',
    background: 'linear-gradient(135deg, hsl(0 0% 98%) 0%, hsl(0 0% 95%) 100%)',
  },
  dark: {
    id: 'dark',
    name: 'Padrão Escuro',
    background: 'linear-gradient(135deg, hsl(240 10% 3.9%) 0%, hsl(240 10% 8%) 100%)',
  },
  feminine: {
    id: 'feminine',
    name: 'Rose Blossom',
    background: 'linear-gradient(135deg, hsl(350 100% 96%) 0%, hsl(340 80% 90%) 100%)',
    pattern: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23f9a8d4' fill-opacity='0.2'%3E%3Cpath d='M30 30c0-5.5 4.5-10 10-10s10 4.5 10 10-4.5 10-10 10c-2.8 0-5.3-1.1-7.1-2.9C31.1 35.3 30 32.8 30 30zM10 30c0-5.5 4.5-10 10-10s10 4.5 10 10-4.5 10-10 10S10 35.5 10 30z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
  },
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Neon Cyberpunk',
    background: 'linear-gradient(135deg, hsl(260 50% 5%) 0%, hsl(280 50% 10%) 50%, hsl(300 50% 5%) 100%)',
    pattern: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23a855f7' stroke-opacity='0.15'%3E%3Cpath d='M0 0h100v100H0z'/%3E%3Cpath d='M0 50h100M50 0v100' stroke-width='0.5'/%3E%3Cpath d='M0 25h100M0 75h100M25 0v100M75 0v100' stroke-width='0.25'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  floral: {
    id: 'floral',
    name: 'Floral Pastel',
    background: 'linear-gradient(135deg, hsl(160 50% 95%) 0%, hsl(200 50% 92%) 100%)',
    pattern: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%2334d399' fill-opacity='0.1'%3E%3Ccircle cx='40' cy='40' r='4'/%3E%3Ccircle cx='40' cy='20' r='3'/%3E%3Ccircle cx='40' cy='60' r='3'/%3E%3Ccircle cx='20' cy='40' r='3'/%3E%3Ccircle cx='60' cy='40' r='3'/%3E%3C/g%3E%3C/svg%3E")`,
  },
  gold: {
    id: 'gold',
    name: 'Gold Premium',
    background: 'linear-gradient(135deg, hsl(40 20% 8%) 0%, hsl(35 30% 12%) 50%, hsl(40 20% 8%) 100%)',
    pattern: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' stroke='%23d4a574' stroke-opacity='0.1'%3E%3Cpath d='M0 0l60 60M60 0L0 60' stroke-width='0.5'/%3E%3C/g%3E%3C/svg%3E")`,
  },
};

export function getThemeBackground(themeId: string): ThemeBackground {
  return THEME_BACKGROUNDS[themeId] || THEME_BACKGROUNDS.dark;
}

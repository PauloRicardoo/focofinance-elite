import { useEffect } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { THEMES } from '@/core/constants/themes';

export function ThemeInitializer() {
  const { settings } = useFinanceStore();

  useEffect(() => {
    const root = document.documentElement;
    const themeId = settings.theme;
    const theme = THEMES.find((t) => t.id === themeId);

    // 1. Limpa todas as classes de tema antigas
    root.classList.remove(
      'light', 'dark', 
      'theme-feminine', 'theme-cyberpunk', 'theme-gold', 'theme-ocean', 
      'theme-arcade', 'theme-floral', 'theme-carbon', 'theme-galaxy', 
      'theme-nature', 'theme-sunset', 'theme-minimal'
    );

    // 2. Adiciona a classe do tema atual
    if (themeId === 'light') {
      root.classList.add('light');
    } else if (themeId !== 'dark') {
      root.classList.add(`theme-${themeId}`);
    }

    // 3. Aplica a Imagem de Fundo (A Correção Definitiva)
    if (theme?.bgImage) {
      // Força a URL da imagem na variável CSS
      root.style.setProperty('--theme-pattern', `url('${theme.bgImage}')`);
    } else {
      root.style.setProperty('--theme-pattern', 'none');
    }

    console.log(`[ThemeManager] Tema aplicado: ${themeId}, Imagem: ${theme?.bgImage || 'Nenhuma'}`);

  }, [settings.theme]); // Roda sempre que o tema mudar

  return null; // Este componente não desenha nada na tela, só roda a lógica
}
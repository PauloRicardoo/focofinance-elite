import { useFinanceStore } from '@/core/store/useFinanceStore';
import { cn } from '@/lib/utils';
import { THEMES } from '@/core/constants/themes'; // 🔥 Importa a lista de temas para saber qual imagem usar

export function AppBackground() {
  const { settings } = useFinanceStore();
  
  // 1. Descobre qual tema está ativo nos ajustes
  const activeThemeId = settings.theme;
  
  // 2. Busca os dados desse tema (incluindo a imagem de fundo) na constante
  const activeTheme = THEMES.find(t => t.id === activeThemeId);
  
  // 3. Define a imagem (prioridade: Imagem do Tema > Nulo)
  const image = activeTheme?.bgImage || null;
  
  // O app é majoritariamente dark, mas podemos verificar se o tema é 'light' se existir
  const isDark = activeThemeId !== 'theme-light';

  return (
    <div 
      className={cn(
        "fixed inset-0 w-full h-full pointer-events-none z-[-1]", 
        "bg-background transition-colors duration-500" // Cor base sólida
      )}
    >
      {image && (
        <>
          {/* A Imagem de Fundo com Fade In/Out */}
          <div 
            key={activeThemeId} // 🔥 O Key força o React a fazer uma transição suave quando muda o ID
            className="absolute inset-0 w-full h-full animate-in fade-in duration-1000"
            style={{
              backgroundImage: `url(${image})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center center',
              backgroundRepeat: 'no-repeat',
            }}
          />
          
          {/* Overlay para garantir leitura do texto */}
          <div className={cn(
            "absolute inset-0 backdrop-blur-[1px]", 
            isDark ? "bg-black/40" : "bg-white/10"
          )} />
          
          {/* Gradiente sutil para o rodapé (ajuda o menu ficar legível) */}
          <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
        </>
      )}
    </div>
  );
}
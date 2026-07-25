import { useFinanceStore } from "@/core/store/useFinanceStore";
import { SOUND_PACKS } from "@/core/constants/themes";

export type SoundType = 
  | 'click' | 'success' | 'error' | 'payment' | 'achievement' 
  | 'tab_change' | 'save' | 'delete' | 'edit' | 'levelUp' | 'toggle' | 'close';

export const playSound = (type: SoundType) => {
  // 1. Pega as configurações do estado global
  const state = useFinanceStore.getState();
  
  // Verifica se o som está ligado no App
  if (state.settings && !state.settings.soundEnabled) {
    return;
  }

  // 2. Identifica o pacote e a pasta
  const packId = state.settings?.soundPack || 'default';
  const pack = SOUND_PACKS.find(p => p.id === packId);

  // 🔥 CORREÇÃO: Fallback de segurança. 
  // Se o pack 'default' não tiver pasta definida, usamos 'classic' (que é a pasta padrão física)
  const folderName = pack?.folder || 'classic';

  // 3. Define o nome do arquivo baseado no tipo de ação
  let filename = 'click.mp3'; 

  switch (type) {
    case 'payment':
    case 'save':
    case 'achievement':
    case 'success':
      filename = 'success.mp3';
      break;
    case 'levelUp':
      filename = 'levelup.mp3'; 
      break;
    case 'error':
      filename = 'error.mp3';
      break;
    case 'delete':
    case 'close':
      filename = 'delete.mp3';
      break;
    case 'tab_change':
    case 'toggle':
      filename = 'click.mp3'; // Pode criar um 'tab.mp3' se quiser depois
      break;
    default:
      filename = 'click.mp3';
      break;
  }

  // 4. Monta o caminho
  // O caminho assume que os arquivos estão em: public/sounds/[PASTA]/[ARQUIVO]
  const audioPath = `/sounds/${folderName}/${filename.toLowerCase()}`;
  
  // 5. Toca o som com tratamento de erro silencioso (para não sujar o console se falhar)
  const audio = new Audio(audioPath);
  audio.volume = 1.0; 

  const playPromise = audio.play();

  if (playPromise !== undefined) {
    playPromise.catch((error) => {
      // Erros comuns: usuário não interagiu com a página ainda, ou arquivo não existe.
      // Suprimimos o erro no console para não poluir, a menos que seja debugging.
      // console.warn("Som não reproduzido:", error); 
    });
  }
};

export const playClick = () => playSound('click');
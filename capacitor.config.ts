import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.seuprojeto.finance',
  appName: '_financefoco',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,       // Tempo de segurança para o React montar a tela
      launchAutoHide: true,           // Esconde sozinho assim que o app estiver pronto
      launchFadeOutDuration: 300,     // Transição suave (fade) em vez de um corte seco
      backgroundColor: "#09090b",     // 🔥 O SEGREDO: Fundo exatamente na cor do seu app (zinc-950)
      androidSplashResourceName: "splash",
      showSpinner: true,              // Ativa o spinner para mostrar que está carregando
      androidSpinnerStyle: "large",
      iosSpinnerStyle: "small",
      spinnerColor: "#10b981",        // 🔥 Cor primária do app (Emerald 500)
      splashFullScreen: true,
      splashImmersive: true,
    }
  }
};

export default config;
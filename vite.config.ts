import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8085,
  },
  
  // 🔥 SOLUÇÃO CAUSA 1: "process is not defined"
  // Muitas libs (como XLSX ou PDF) buscam variáveis de node que não existem no Android.
  // Isso cria essas variáveis vazias para enganar a lib e evitar o crash.
  define: {
    'process.env': {},
    'global': 'globalThis',
  },

  plugins: [
    react(),
  ],
  
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // 🔥 CONFIGURAÇÃO BLINDADA (ANTI-CRASH ANDROID)
  build: {
    outDir: 'dist',
    sourcemap: false, // Essencial para performance no mobile
    minify: 'esbuild',
    
    // Garante compatibilidade com WebViews Android
    target: 'es2020', 
    
    // Evita avisos chatos no terminal
    chunkSizeWarningLimit: 1500, 

    rollupOptions: {
      output: {
        // A MÁGICA DO CHUNK SPLIT (EVITA MEMORY LEAK NA INICIALIZAÇÃO)
        manualChunks: (id) => {
          
          // 1. O PESO PESADO (EXCEL) - CAUSA Nº 2 E 4
          // Se isso carregar no boot, o app fecha. Isolamos aqui.
          if (id.includes('node_modules/xlsx')) {
            return 'heavy-xlsx';
          }

          // 2. FIREBASE (SOCKETS E NETWORK)
          // Isolado para não travar a thread principal ao abrir
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) {
            return 'vendor-firebase';
          }

          // 3. PDF E EXPORTAÇÃO
          // Outro vilão de memória. Só carrega se o usuário pedir PDF.
          if (id.includes('node_modules/jspdf') || id.includes('node_modules/html2canvas')) {
            return 'heavy-pdf';
          }

          // 4. O MOTOR (REACT)
          if (id.includes('node_modules/react') || 
              id.includes('node_modules/react-dom') || 
              id.includes('node_modules/react-router-dom')) {
            return 'vendor-react';
          }

          // 5. UI (PEDAÇOS VISUAIS)
          if (id.includes('node_modules/lucide-react') || 
              id.includes('node_modules/@radix-ui') || 
              id.includes('node_modules/sonner') ||
              id.includes('node_modules/clsx') ||
              id.includes('node_modules/tailwind-merge')) {
            return 'vendor-ui';
          }

          // 6. O CÉREBRO (STORE E NATIVO)
          if (id.includes('node_modules/zustand') || 
              id.includes('node_modules/@tanstack') || 
              id.includes('node_modules/@capacitor') ||
              id.includes('node_modules/date-fns')) {
            return 'vendor-core';
          }
          
          // O resto fica no index, mas agora ele está LEVE.
        }
      }
    }
  }
}));
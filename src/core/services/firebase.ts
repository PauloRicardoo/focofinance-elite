// src/core/services/firebase.ts

import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager,
  serverTimestamp,
  increment,
  Firestore 
} from "firebase/firestore";
import { 
  getAuth, 
  setPersistence, 
  browserLocalPersistence, 
  indexedDBLocalPersistence,
  inMemoryPersistence,
  Auth,
  GoogleAuthProvider
} from "firebase/auth";
import { Capacitor } from "@capacitor/core";

// ⚠️ SUAS CREDENCIAIS REAIS DO PROJETO FOCOFINANCE
const firebaseConfig = {
  apiKey: "AIzaSyAVdVTbG9pjJB1SWzMzQbE87QbQpLwFAJg",
  authDomain: "focofinance-1351b.firebaseapp.com",
  projectId: "focofinance-1351b",
  storageBucket: "focofinance-1351b.firebasestorage.app",
  messagingSenderId: "569137243778",
  appId: "1:569137243778:web:3e4ff22d6370436081369b",
  measurementId: "G-PEVQ6T5BY1"
};

// 🔥 1. PROTEÇÃO ANTI-CRASH (SINGLETON)
let app: FirebaseApp;
if (getApps().length > 0) {
  app = getApp();
} else {
  app = initializeApp(firebaseConfig);
}

// 🔥 2. CONFIGURAÇÃO DO BANCO DE DADOS (FIRESTORE) COM OFFLINE NATIVO V10
// O "persistentLocalCache" já é a versão mais moderna e segura do "Modo Metrô"!
const db: Firestore = initializeFirestore(app, {
  localCache: persistentLocalCache({
    tabManager: persistentMultipleTabManager() 
  })
});

// 🔥 3. CONFIGURAÇÃO DE AUTENTICAÇÃO
const auth: Auth = getAuth(app);
const googleProvider = new GoogleAuthProvider(); // ✅ Configura o motor do Google

// Opcional: força o Google a sempre pedir para escolher a conta
googleProvider.setCustomParameters({ prompt: 'select_account' });

// 🔥 4. GERENCIAMENTO DE PERSISTÊNCIA ASSÍNCRONA
(async () => {
  try {
    await setPersistence(auth, indexedDBLocalPersistence);
  } catch (err) {
    try {
      await setPersistence(auth, browserLocalPersistence);
    } catch (err2) {
      console.warn("⚠️ Falha na persistência local.");
      if (Capacitor.isNativePlatform()) {
        await setPersistence(auth, inMemoryPersistence).catch(() => {});
      }
    }
  } 
})();

// 🔥 5. EXPORTS UTILITÁRIOS
export { 
  app, 
  db, 
  auth, 
  googleProvider, // ✅ Exportado para usar nos botões de login
  serverTimestamp,
  increment 
};
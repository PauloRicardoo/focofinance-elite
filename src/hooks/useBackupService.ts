// src/hooks/useBackupService.ts
// ============================================================================
// VERSÃO V3.0 — CLOUD SYNC & IDENTIDADE ELITE
// INTEGRADO: FIREBASE CLOUD STORAGE + GOOGLE IDENTITY CAPTURE
// DESIGN: TRANSAÇÕES ATÔMICAS + PERSISTÊNCIA DE CONFIGURAÇÕES DE INTERFACE
// ============================================================================

import { useState, useCallback } from 'react';
import { initDB, clearAllIndexedDB } from '@/lib/indexedDB';
import { db, auth } from '@/core/services/firebase';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { toast } from 'sonner';

export function useBackupService() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { user, settings, updateUser, updateSettings } = useFinanceStore();

  // ============================================================================
  // 🔍 HELPERS DE ACESSO NATIVO AO INDEXEDDB
  // ============================================================================
  const getAllFromStore = async (dbInstance: IDBDatabase, storeName: string): Promise<any[]> => {
    return new Promise((resolve, reject) => {
      if (!dbInstance.objectStoreNames.contains(storeName)) {
        resolve([]);
        return;
      }
      const transaction = dbInstance.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  };

  // ============================================================================
  // ☁️ SISTEMA DE SINCRONIZAÇÃO EM NUVEM (CLOUD SYNC)
  // ============================================================================
  
  /**
   * Salva o estado atual do usuário e configurações no Firestore.
   * Garante que abas inibidas e temas sejam preservados.
   */
  const syncToCloud = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.isAnonymous) return;

    try {
      const userRef = doc(db, 'users', currentUser.uid);
      const cloudData = {
        profile: {
          name: user.name,
          salary: user.salary,
          salaryDay: user.salaryDay,
          level: user.level,
          xp: user.xp,
          avatarIcon: user.avatarIcon,
          photoURL: currentUser.photoURL // Captura a foto real do Google
        },
        settings: {
          theme: settings.theme,
          visibleTabs: settings.visibleTabs,
          showFab: settings.showFab,
          privacyMode: settings.privacyMode,
          notificationLevel: settings.notificationLevel,
          currency: settings.currency
        },
        updatedAt: new Date().toISOString()
      };

      await setDoc(userRef, cloudData, { merge: true });
      console.log("✅ Cloud Sync: Dados salvos no Google Cloud.");
    } catch (error) {
      console.error("❌ Cloud Sync Error:", error);
    }
  }, [user, settings]);

  /**
   * Recupera dados da nuvem ao logar com Google.
   * Atualiza a identidade visual (Foto/Nome) e interface.
   */
  const pullFromCloud = useCallback(async () => {
    const currentUser = auth.currentUser;
    if (!currentUser || currentUser.isAnonymous) return;

    try {
      setIsProcessing(true);
      const userRef = doc(db, 'users', currentUser.uid);
      const snap = await getDoc(userRef);

      if (snap.exists()) {
        const data = snap.data();
        
        // 1. Restaurar Perfil (Identidade Elite)
        updateUser({
          name: data.profile?.name || currentUser.displayName || user.name,
          salary: data.profile?.salary || user.salary,
          salaryDay: data.profile?.salaryDay || user.salaryDay,
          level: data.profile?.level || user.level,
          xp: data.profile?.xp || user.xp,
          avatarIcon: data.profile?.avatarIcon || user.avatarIcon,
          // Prioridade para a foto real do Google se não houver avatar customizado
          avatarImage: currentUser.photoURL || undefined 
        });

        // 2. Restaurar Interface (Inibições e Temas)
        updateSettings({
          theme: data.settings?.theme || settings.theme,
          visibleTabs: data.settings?.visibleTabs || settings.visibleTabs,
          showFab: data.settings?.showFab !== undefined ? data.settings.showFab : settings.showFab,
          privacyMode: data.settings?.privacyMode || settings.privacyMode,
          notificationLevel: data.settings?.notificationLevel || settings.notificationLevel
        });

        toast.success("Sincronização Google concluída!");
      } else {
        // Se for o primeiro login, já sobe os dados locais para a nuvem
        await syncToCloud();
      }
    } catch (error) {
      console.error("❌ Pull Cloud Error:", error);
      toast.error("Erro ao recuperar dados da nuvem.");
    } finally {
      setIsProcessing(false);
    }
  }, [updateUser, updateSettings, syncToCloud]);

  // ============================================================================
  // 📤 EXPORTAÇÃO MANUAL (ARQUIVO JSON)
  // ============================================================================
  const exportData = async () => {
    try {
      setIsProcessing(true);
      const dbInstance = await initDB();
      
      const payload = {
        version: '2.0-ELITE',
        timestamp: new Date().toISOString(),
        user_id: auth.currentUser?.uid || 'local_user',
        data: {
          financialData: await getAllFromStore(dbInstance, 'financialData'),
          avatar: await getAllFromStore(dbInstance, 'avatar'),
          coupleMode: await getAllFromStore(dbInstance, 'coupleMode'),
          notificationHistory: await getAllFromStore(dbInstance, 'notification_history'),
          appSettings: settings,
          userProfile: user
        }
      };

      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FocoFinance_Elite_Backup_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      toast.success("Backup local gerado com sucesso!");
      return true;
    } catch (error) {
      console.error('Export Error:', error);
      toast.error("Falha ao gerar arquivo de backup.");
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  // ============================================================================
  // 📥 IMPORTAÇÃO MANUAL (ARQUIVO JSON)
  // ============================================================================
  const importData = async (file: File) => {
    try {
      setIsProcessing(true);
      const text = await file.text();
      const backup = JSON.parse(text);

      if (!backup.data || !backup.data.financialData) {
        throw new Error('Formato de arquivo incompatível.');
      }

      const confirm = window.confirm('⚠️ ALERTA DE SEGURANÇA: Restaurar um backup apagará todos os dados atuais deste dispositivo. Confirmar?');
      if (!confirm) return false;

      await clearAllIndexedDB();
      const dbInstance = await initDB();

      return new Promise<boolean>((resolve, reject) => {
        const stores = ['financialData', 'avatar', 'coupleMode', 'notification_history'];
        const validStores = stores.filter(s => dbInstance.objectStoreNames.contains(s));
        const tx = dbInstance.transaction(validStores, 'readwrite');

        tx.oncomplete = () => {
          // Se houver perfil no backup, restaura na Store
          if (backup.data.userProfile) updateUser(backup.data.userProfile);
          if (backup.data.appSettings) updateSettings(backup.data.appSettings);
          
          toast.success("Sistema restaurado! Reiniciando...");
          setTimeout(() => window.location.reload(), 1500);
          resolve(true);
        };

        tx.onerror = () => reject(tx.error);

        const putData = (name: string, items: any[]) => {
          if (items && items.length > 0 && validStores.includes(name)) {
            const store = tx.objectStore(name);
            items.forEach(item => store.put(item));
          }
        };

        putData('financialData', backup.data.financialData);
        putData('avatar', backup.data.avatar);
        putData('coupleMode', backup.data.coupleMode);
        putData('notification_history', backup.data.notificationHistory);
      });

    } catch (error) {
      console.error('Import Error:', error);
      toast.error("Arquivo corrompido ou inválido.");
      return false;
    } finally {
      setIsProcessing(false);
    }
  };

  return { 
    exportData, 
    importData, 
    syncToCloud, 
    pullFromCloud, 
    isProcessing 
  };
}
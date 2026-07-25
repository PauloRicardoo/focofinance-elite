// src/lib/indexedDB.ts
// FocoFinance - IndexedDB Service (V4.1 - Strict)
// Gerencia armazenamento local persistente para Avatares, Backups, Cache e Logs de Notificação.

const DB_NAME = 'FocoFinanceDB';
const DB_VERSION = 2;

export interface StoredAvatar {
  id: string;
  imageData: string;
  overlayIcon: string; 
  compositeImage?: string;
  updatedAt: string;
}

export interface NotificationLogEntry {
  id: string;      
  type: string;    
  trigger: string; 
  sentAt: string;  
}

// Interfaces auxiliares mantidas para compatibilidade com sistema de backup
export interface CoupleMode {
  enabled: boolean;
  user1Income: number;
  user2Income: number;
  user1Percentage: number;
  user2Percentage: number;
}

let db: IDBDatabase | null = null;

// Initialize IndexedDB
export async function initDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (db) {
      resolve(db);
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      reject(request.error);
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result;

      // Stores Core
      if (!database.objectStoreNames.contains('avatar')) {
        database.createObjectStore('avatar', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('financialData')) {
        database.createObjectStore('financialData', { keyPath: 'id' });
      }
      if (!database.objectStoreNames.contains('backups')) {
        const backupsStore = database.createObjectStore('backups', { keyPath: 'id' });
        backupsStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
      if (!database.objectStoreNames.contains('coupleMode')) {
        database.createObjectStore('coupleMode', { keyPath: 'id' });
      }
      
      // Store de Notificações
      if (!database.objectStoreNames.contains('notification_history')) {
        const notifStore = database.createObjectStore('notification_history', { keyPath: 'id' });
        notifStore.createIndex('sentAt', 'sentAt', { unique: false });
      }
    };
  });
}

// --- AVATAR OPERATIONS ---
export async function saveAvatar(avatar: StoredAvatar): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['avatar'], 'readwrite');
    const store = transaction.objectStore('avatar');
    const request = store.put(avatar);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getAvatar(): Promise<StoredAvatar | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['avatar'], 'readonly');
    const store = transaction.objectStore('avatar');
    const request = store.get('user-avatar');
    request.onsuccess = () => resolve(request.result || null);
    request.onerror = () => reject(request.error);
  });
}

// --- COUPLE MODE OPERATIONS ---
export async function saveCoupleMode(data: CoupleMode): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['coupleMode'], 'readwrite');
    const store = transaction.objectStore('coupleMode');
    const request = store.put({ id: 'couple-mode', ...data });
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

export async function getCoupleMode(): Promise<CoupleMode | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['coupleMode'], 'readonly');
    const store = transaction.objectStore('coupleMode');
    const request = store.get('couple-mode');
    request.onsuccess = () => {
      const result = request.result;
      if (result) {
        const { id, ...coupleData } = result;
        resolve(coupleData as CoupleMode);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => reject(request.error);
  });
}

// --- BACKUP OPERATIONS ---
export async function saveBackup(data: string): Promise<string> {
  const database = await initDB();
  const id = `backup-${Date.now()}`;
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['backups'], 'readwrite');
    const store = transaction.objectStore('backups');
    const request = store.put({ id, data, createdAt: new Date().toISOString() });
    request.onsuccess = () => resolve(id);
    request.onerror = () => reject(request.error);
  });
}

export async function getLatestBackup(): Promise<{ id: string; data: string; createdAt: string } | null> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['backups'], 'readonly');
    const store = transaction.objectStore('backups');
    const index = store.index('createdAt');
    const request = index.openCursor(null, 'prev');
    request.onsuccess = () => resolve(request.result ? request.result.value : null);
    request.onerror = () => reject(request.error);
  });
}

// --- CLEAR ALL ---
export async function clearAllIndexedDB(): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['avatar', 'financialData', 'backups', 'coupleMode', 'notification_history'], 'readwrite');
    transaction.objectStore('avatar').clear();
    transaction.objectStore('financialData').clear();
    transaction.objectStore('backups').clear();
    transaction.objectStore('coupleMode').clear();
    transaction.objectStore('notification_history').clear();
    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

// --- NOTIFICATION OPERATIONS (STRICT & SAFE) ---

/**
 * Salva log de notificação e executa limpeza automática (TTL 30 dias).
 */
export async function saveNotificationLog(id: string, type: string, trigger: string): Promise<void> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['notification_history'], 'readwrite');
    const store = transaction.objectStore('notification_history');
    
    // Salva o log atual
    store.put({
      id,
      type, // Engine usa 'category', aqui salvamos como 'type'
      trigger,
      sentAt: new Date().toISOString()
    });

    // Limpeza (TTL): Remove logs com mais de 30 dias para evitar inchaço
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const limitISO = thirtyDaysAgo.toISOString();

    const cursorReq = store.openCursor();
    cursorReq.onsuccess = (e) => {
      const cursor = (e.target as IDBRequest).result;
      if (cursor) {
        if (cursor.value.sentAt < limitISO) {
          cursor.delete(); // Deleta logs antigos
        }
        cursor.continue();
      }
    };

    transaction.oncomplete = () => resolve();
    transaction.onerror = () => reject(transaction.error);
  });
}

/**
 * Busca log específico (para verificação de duplicidade).
 */
export async function getNotificationLog(id: string): Promise<NotificationLogEntry | undefined> {
  const database = await initDB();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(['notification_history'], 'readonly');
    const store = transaction.objectStore('notification_history');
    const request = store.get(id);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

/**
 * Retorna contagem de notificações enviadas HOJE.
 * Retorna 0 em caso de erro para não travar o fluxo.
 */
export async function getDailyNotificationCount(): Promise<number> {
  try {
    const database = await initDB();
    return new Promise((resolve) => {
      const transaction = database.transaction(['notification_history'], 'readonly');
      const store = transaction.objectStore('notification_history');
      const today = new Date().toISOString().split('T')[0];
      let count = 0;
      
      const request = store.openCursor();
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          if (cursor.value.sentAt && cursor.value.sentAt.startsWith(today)) {
            count++;
          }
          cursor.continue();
        } else {
          resolve(count);
        }
      };
      request.onerror = () => {
        // Falha silenciosa: retorna 0
        resolve(0);
      };
    });
  } catch (error) {
    return 0;
  }
}

/**
 * Retorna data do último envio de uma categoria específica (para Cooldown).
 */
export async function getLastNotificationTime(category: string): Promise<Date | null> {
  try {
    const database = await initDB();
    return new Promise((resolve) => {
      const transaction = database.transaction(['notification_history'], 'readonly');
      const store = transaction.objectStore('notification_history');
      let lastDate: Date | null = null;
      
      const request = store.openCursor();
      request.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest).result;
        if (cursor) {
          if (cursor.value.type === category) {
            const currentSentAt = new Date(cursor.value.sentAt);
            if (!lastDate || currentSentAt > lastDate) {
              lastDate = currentSentAt;
            }
          }
          cursor.continue();
        } else {
          resolve(lastDate);
        }
      };
      request.onerror = () => resolve(null);
    });
  } catch (e) {
    return null;
  }
}

// --- HELPER: Composite Avatar ---
export function createCompositeAvatar(imageData: string, overlayIcon: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) { reject(new Error('No context')); return; }

    const img = new Image();
    img.onload = () => {
      canvas.width = 200; canvas.height = 200;
      ctx.beginPath(); ctx.arc(100, 100, 100, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
      ctx.drawImage(img, 0, 0, 200, 200);
      ctx.restore();
      ctx.font = '48px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const iconMap: Record<string, string> = { star: '⭐', crown: '👑', lightning: '⚡', heart: '❤️', diamond: '💎', fire: '🔥', trophy: '🏆', rocket: '🚀', money: '💰', sparkles: '✨' };
      const emoji = iconMap[overlayIcon] || '⭐';
      ctx.beginPath(); ctx.arc(165, 165, 30, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'; ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillText(emoji, 165, 165);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Failed load image'));
    img.src = imageData;
  });
}
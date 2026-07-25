  // src/core/notifications/types.ts

  // ✅ CATEGORIAS OFICIAIS DE NOTIFICAÇÃO
  export type NotificationCategory = 
    | "debt" 
    | "goal" 
    | "advisory" 
    | "cofrinho" 
    | "summary" 
    | "promotion" 
    | "system" 
    | "couple" 
    | "date"; 

  export type NotificationPriority = "low" | "medium" | "high";

  // ✅ EXPORTANDO NotificationEvent (Corrige o Erro 1)
  export interface NotificationEvent {
    id: string;
    category: NotificationCategory;
    priority: NotificationPriority;
    title: string;
    body: string;
    actionLabel?: string;
    actionLink?: string;
    date: string;
    timestamp: number;
    read: boolean;
    meta?: Record<string, any>;
  }

  // ✅ EXPORTANDO UserPreferences (Corrige o Erro 2)
  export interface UserPreferences {
    notifyDebts: boolean;
    notifyGoals: boolean;
    notifyScore: boolean;
    notifyPromos: boolean;
    notificationLevel: 'low' | 'normal' | 'high';
    debtNotifyMode: 'all' | 'critical';
    quietHoursStart?: string;
    quietHoursEnd?: string;
    muteUntil?: string | null;
  }
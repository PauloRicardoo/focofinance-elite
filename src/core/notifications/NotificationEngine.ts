// src/core/notifications/NotificationEngine.ts
// ============================================================================
// VERSÃO ELITE V2.0: PADRÃO BANCÁRIO (MODERAÇÃO E SILÊNCIO ABSOLUTO)
// FOCO: 2x ao dia para dívidas críticas (AM/PM), respeito ao sono e anti-spam.
// ============================================================================

import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useSavingsStore } from '@/core/store/useSavingsStore'; 
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { MESSAGE_BANK, formatMessage, pickRandom } from './messages/metas'; 
import type { NotificationEvent, NotificationPriority, UserPreferences } from './types';
import { formatCurrency } from '@/core/utils/helpers';
import {
  saveNotificationLog,
  getNotificationLog,
  getDailyNotificationCount,
  getLastNotificationTime
} from '@/lib/indexedDB';

// Regras de cooldown (horas) para avisos não críticos
const COOLDOWN_RULES: Record<string, number> = {
  goal: 48,      // Progresso de metas a cada 2 dias
  advisory: 72,  // Alerta de depósito sugerido a cada 3 dias
  couple: 4,     // Casal (confirmação de pagamentos)
  promotion: 24, // Promoções uma vez por dia
  system: 24,
  date: 168      // Datas comemorativas uma vez por semana
};

export class NotificationEngine {
  private static DAILY_LIMIT = 6; // Aumentado um pouco para acomodar 2x/dia (AM/PM)

  // ============================================================================
  // ⏰ DESPERTADOR DE DÍVIDAS (ALARME NATIVO DO CELULAR)
  // ============================================================================
  public static async scheduleDebtReminder(debtId: string, debtName: string, dueDate: string): Promise<void> {
    try {
      const { Capacitor } = await import('@capacitor/core');
      if (Capacitor.getPlatform() === 'web') return; 

      const { LocalNotifications } = await import('@capacitor/local-notifications');
      const { display } = await LocalNotifications.requestPermissions();
      if (display !== 'granted') return;

      const due = new Date(dueDate);
      due.setDate(due.getDate() - 1); 
      due.setHours(9, 0, 0, 0);

      if (due.getTime() < Date.now()) return;

      await LocalNotifications.schedule({
        notifications: [
          {
            id: this.stableIdNum(`reminder-${debtId}`),
            title: 'FocoFinance: Conta Vencendo! 🚨',
            body: `Amanhã é o dia de pagar: ${debtName}. O dinheiro já tá na mão?`,
            schedule: { at: due },
            channelId: 'foco_finance_alerts',
            smallIcon: 'ic_stat_icon',
            sound: 'beep.wav',
            extra: { debtId }
          }
        ]
      });
    } catch (e) {
      console.warn('Falha ao agendar despertador de dívida:', e);
    }
  }

  public static async enqueue(eventOrList: NotificationEvent | NotificationEvent[]): Promise<void> {
    const list = Array.isArray(eventOrList) ? eventOrList : [eventOrList];

    for (const ev of list) {
      try {
        const already = await getNotificationLog(ev.id);
        if (already) continue;

        await saveNotificationLog(ev.id, ev.category, 'manual');
        await this.notifyImmediate(ev);
      } catch (e) {
        console.warn(`NotificationEngine.enqueue erro [${ev?.id ?? 'unknown'}]:`, e);
      }
    }
  }

  public static async notifyImmediate(ev: NotificationEvent): Promise<void> {
    try {
      const { Capacitor } = await import('@capacitor/core');
      const platform = Capacitor.getPlatform();

      if (platform === 'web') {
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new CustomEvent('foco:notification', { detail: ev }));
        }
        return;
      }

      const { LocalNotifications } = await import('@capacitor/local-notifications');
      await LocalNotifications.schedule({
        notifications: [
          {
            id: this.stableIdNum(ev.id),
            title: ev.title,
            body: ev.body,
            schedule: { at: new Date(Date.now() + 500) },
            channelId: 'foco_finance_alerts',
            smallIcon: 'ic_stat_icon',
            sound: 'beep.wav',
            extra: { actionLink: ev.actionLink || null }
          }
        ]
      });
    } catch (e) {
      console.warn('notifyImmediate falhou:', e);
    }
  }

  // ============================================================================
  // 🧠 PROCESSAMENTO BANCÁRIO (FILTROS ANTI-SPAM E HORÁRIO)
  // ============================================================================
  public static async processCandidates(prefs: UserPreferences): Promise<NotificationEvent[]> {
    const now = new Date();

    if (prefs.muteUntil && now < new Date(prefs.muteUntil)) return [];

    // REGRA 1: BLOQUEIO ABSOLUTO DE MADRUGADA (Nem alertas críticos passam)
    const qStart = prefs.quietHoursStart || '22:00';
    const qEnd = prefs.quietHoursEnd || '08:00';
    const [sh, sm] = qStart.split(':').map(Number);
    const [eh, em] = qEnd.split(':').map(Number);
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;

    const isQuiet = startMin > endMin 
      ? nowMin >= startMin || nowMin < endMin 
      : nowMin >= startMin && nowMin < endMin;

    // Se for horário de silêncio, aborte TUDO. Nada de spam enquanto dorme.
    if (isQuiet) return [];

    const dailyCount = await getDailyNotificationCount();
    let slots = this.DAILY_LIMIT - dailyCount;
    if (slots <= 0) return [];

    const candidates = this.generateCandidates();
    const priorityMap: Record<NotificationPriority, number> = { high: 3, medium: 2, low: 1 };
    candidates.sort((a, b) => (priorityMap[b.priority] || 0) - (priorityMap[a.priority] || 0));

    const selected: NotificationEvent[] = [];
    const seenCategory: Record<string, boolean> = {};

    for (const c of candidates) {
      if (slots <= 0) break;

      if (c.category === 'debt' && !prefs.notifyDebts) continue;
      if (c.category === 'goal' && !prefs.notifyGoals) continue;
      if (c.category === 'promotion' && !prefs.notifyPromos) continue;
      if (prefs.notificationLevel === 'low' && c.priority !== 'high') continue;

      // Impede duas notificações da mesma categoria de uma vez
      if (seenCategory[c.category]) continue;

      // REGRA 2: VALIDAÇÃO PELO ID EXATO
      // Se já mandou ESSE ID específico (ex: dívida X na parte da manhã), ele ignora.
      const already = await getNotificationLog(c.id);
      if (already) continue;

      // Cooldown genérico apenas para não-críticos (dívidas já são tratadas pelo ID de tempo AM/PM)
      if (c.category !== 'debt' && c.priority !== 'high') {
        const last = await getLastNotificationTime(c.category);
        if (last) {
          const hoursSince = (now.getTime() - last.getTime()) / (1000 * 60 * 60);
          const required = COOLDOWN_RULES[c.category] || 24;
          if (hoursSince < required) continue;
        }
      }

      seenCategory[c.category] = true;
      selected.push(c);
      slots--;
    }

    return selected;
  }

  public static async markAsSent(notification: NotificationEvent): Promise<void> {
    try {
      await saveNotificationLog(notification.id, notification.category, 'auto');
    } catch (e) {
      console.warn('markAsSent failed', e);
    }
  }

  // ============================================================================
  // 🎯 GERAÇÃO DE CANDIDATOS E JANELAS DE TEMPO (AM / PM)
  // ============================================================================
  private static generateCandidates(): NotificationEvent[] {
    const store = useFinanceStore.getState();
    const savingsStore = useSavingsStore.getState();
    const coupleStore = useCoupleStore.getState();

    const notifications: NotificationEvent[] = [];
    const now = new Date();
    const myUid = store.user.id;

    // String para garantir 1 disparo por dia
    const todayStr = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    
    // Janela de Tempo: Manhã (Até 14h) ou Tarde/Noite (Depois das 14h)
    const timeWindow = now.getHours() < 14 ? 'AM' : 'PM';

    // 1. DÍVIDAS
    (store.debts || []).forEach((debt: any) => {
      (debt.installments || []).forEach((inst: any) => {
        if (inst.status === 'paid' || !inst.dueDate) return;
        
        const due = new Date(inst.dueDate);
        due.setHours(0,0,0,0);
        const today = new Date();
        today.setHours(0,0,0,0);
        const diffDays = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

        let template = '';
        let priority: NotificationPriority = 'low';
        let title = 'Aviso de Conta';
        let id = '';

        if (diffDays < 0) {
          template = pickRandom(MESSAGE_BANK.debts.overdue);
          priority = 'high';
          title = 'Conta Atrasada!';
          id = `debt-overdue-${inst.id}-${todayStr}-${timeWindow}`; // Dispara 1x Manhã e 1x Tarde
        } else if (diffDays === 0) {
          template = pickRandom(MESSAGE_BANK.debts.due_today);
          priority = 'high';
          title = 'Vence Hoje';
          id = `debt-today-${inst.id}-${todayStr}-${timeWindow}`; // Dispara 1x Manhã e 1x Tarde
        } else if (diffDays === 1) {
          template = pickRandom(MESSAGE_BANK.debts.upcoming[1]);
          priority = 'medium';
          title = 'Vence Amanhã';
          id = `debt-upc1-${inst.id}-${todayStr}`; // Dispara SÓ 1x ao dia
        } else if (diffDays === 3) {
          template = pickRandom(MESSAGE_BANK.debts.upcoming[3]);
          priority = 'low';
          title = 'Vencimento Próximo';
          id = `debt-upc3-${inst.id}-${todayStr}`; // Dispara SÓ 1x ao dia
        }

        if (template && id) {
          notifications.push({
            id,
            category: 'debt',
            priority,
            title,
            body: formatMessage(template, { name: debt.name }),
            actionLabel: 'Pagar',
            actionLink: '/debts',
            date: now.toISOString(),
            timestamp: Date.now(),
            read: false
          });
        }
      });
    });

    // 2. METAS E COFRINHOS
    (savingsStore.goals || []).forEach((goal) => {
      const current = goal.currentAmount || 0;
      const target = goal.targetAmount || 0;
      if (target <= 0) return;

      const pct = Math.floor((current / target) * 100);
      const milestones = [100, 75, 50, 25, 10];
      const hit = milestones.find(m => pct >= m);

      if (hit) {
        const template = pickRandom((MESSAGE_BANK.goals.progress as any)[hit]);
        if (template) {
          notifications.push({
            id: `goal-progress-${goal.id}-${hit}`,
            category: 'goal',
            priority: hit === 100 ? 'high' : 'medium',
            title: hit === 100 ? 'Meta Alcançada! 🏆' : 'Progresso na Meta',
            body: formatMessage(template, { name: goal.name }),
            actionLabel: 'Ver',
            actionLink: '/savings',
            date: now.toISOString(),
            timestamp: Date.now(),
            read: false
          });
        }
      }

      if (!goal.isCompleted && goal.monthlyTarget && goal.monthlyTarget > 0) {
        const template = pickRandom(MESSAGE_BANK.goals.advisory.suggested);
        notifications.push({
          id: `goal-advisory-${goal.id}-${now.getMonth()}`,
          category: 'advisory',
          priority: 'medium',
          title: 'Dica de Planejamento',
          body: formatMessage(template, { 
            name: goal.name, 
            amount: formatCurrency(goal.monthlyTarget, store.settings.locale, store.settings.currency),
            date: goal.goalDate ? new Date(goal.goalDate).toLocaleDateString() : 'no prazo'
          }),
          actionLabel: 'Depositar',
          actionLink: '/savings',
          date: now.toISOString(),
          timestamp: Date.now(),
          read: false
        });
      }
    });

    // 3. PROMOÇÕES
    const promos = (store as any).promotions || [];
    promos.forEach((promo: any) => {
      if (promo.isActive) {
        notifications.push({
          id: `promo-${promo.id}`,
          category: 'promotion',
          priority: 'medium',
          title: promo.title || 'Nova Promoção!',
          body: promo.description || 'Confira as novidades na aba de promoções.',
          actionLabel: 'Ver',
          actionLink: '/promotions',
          date: now.toISOString(),
          timestamp: Date.now(),
          read: false
        });
      }
    });

    // 4. DATAS ESPECIAIS (Apenas 1x no dia)
    const dateKey = `${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const dateMessages = (MESSAGE_BANK.dates as any)[dateKey];
    if (dateMessages) {
      notifications.push({
        id: `date-holiday-${dateKey}-${now.getFullYear()}`,
        category: 'date',
        priority: 'medium',
        title: 'Foco no Calendário',
        body: pickRandom(dateMessages),
        date: now.toISOString(),
        timestamp: Date.now(),
        read: false
      });
    }

    // 5. CASAL (Sincronização - 1x por dia se houver pendência)
    const pendingSettlements = coupleStore.groupData?.settlements?.filter(
      (s: any) => s.status === 'pending' && s.to === myUid
    );
    if (pendingSettlements?.length > 0) {
      notifications.push({
        id: `couple-pending-${todayStr}`,
        category: 'couple',
        priority: 'high',
        title: 'Confirmação no Casal',
        body: `Você tem ${pendingSettlements.length} pagamento(s) aguardando confirmação.`,
        actionLabel: 'Ver Casal',
        actionLink: '/couple',
        date: now.toISOString(),
        timestamp: Date.now(),
        read: false
      });
    }

    // 6. SISTEMA
    const salary = store.user?.salary || 0;
    if (salary > 0) {
      (store.debts || []).forEach((d: any) => {
        (d.installments || []).forEach((inst: any) => {
          if (inst.status === 'paid' && inst.paidAt && Number(inst.value) > salary) {
            const diffMs = now.getTime() - new Date(inst.paidAt).getTime();
            if (diffMs / (1000 * 60 * 60) < 24) {
              notifications.push({
                id: `system-${inst.id}-salary-alert`,
                category: 'system',
                priority: 'high',
                title: 'Alerta de Saldo',
                body: `Um pagamento maior que seu salário foi detectado. Deseja informar outra fonte de renda?`,
                actionLabel: 'Informar',
                actionLink: '/income',
                date: now.toISOString(),
                timestamp: Date.now(),
                read: false
              });
            }
          }
        });
      });
    }

    return notifications;
  }

  // --- HELPERS INTERNOS ---
  private static stableId(id: string): number {
    let hash = 0;
    for (let i = 0; i < id.length; i++) {
      hash = (hash << 5) - hash + id.charCodeAt(i);
      hash |= 0; 
    }
    return Math.abs(hash);
  }

  private static stableIdNum(id: string): number {
    return this.stableId(id) % 2147483647; 
  }
}
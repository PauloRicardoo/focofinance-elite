// src/hooks/useNotificationEngine.ts
import { useEffect, useCallback, useRef } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Capacitor } from '@capacitor/core';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { useTaskStore } from '@/features/tasks/store/useTaskStore'; // ✅ NOVO
import { NotificationEngine } from '@/core/notifications/NotificationEngine';
import type { UserPreferences, NotificationEvent } from '@/core/notifications/types';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { parseISO, isAfter } from 'date-fns';

export function useNotificationEngine() {
  const navigate = useNavigate();
  const channelCreatedRef = useRef(false);
  const runningRef = useRef(false);

  const settings = useFinanceStore((s) => s.settings);
  const tasks = useTaskStore((s) => s.tasks); // ✅ MONITORANDO TAREFAS

  const createChannelSafe = useCallback(async () => {
    const platform = Capacitor.getPlatform();
    if (platform !== 'android') return;
    try {
      await LocalNotifications.createChannel({
        id: 'foco_finance_alerts',
        name: 'Alertas Financeiros',
        importance: 5,
        description: 'Notificações inteligentes (Metas, Dívidas e Missões)',
        sound: 'beep.wav',
        visibility: 1,
        vibration: true
      });
      channelCreatedRef.current = true;
    } catch (e) {
      console.warn('createChannel falhou:', e);
    }
  }, []);

  /**
   * ✅ NOVO: AGENDADOR DE MISSÕES (TASKS)
   * Transforma suas tarefas em alarmes reais no sistema.
   */
  const scheduleTaskAlarms = useCallback(async () => {
    if (Capacitor.getPlatform() === 'web') return;

    try {
      // Limpa agendamentos anteriores para evitar duplicidade
      const pending = await LocalNotifications.getPending();
      if (pending.notifications.length > 0) {
        // Opcional: filtrar apenas as que são do tipo 'task' se houver IDs mapeados
      }

      const tasksToSchedule = tasks.filter(t => !t.completed && t.date);

      for (const task of tasksToSchedule) {
        const taskDate = task.time ? `${task.date}T${task.time}` : `${task.date}T09:00:00`;
        const scheduleAt = parseISO(taskDate);

        if (isAfter(scheduleAt, new Date())) {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: generateIdNum(task.id),
                title: `🎯 Missão: ${task.title}`,
                body: `Lembrete da categoria ${task.category.toUpperCase()}`,
                schedule: { at: scheduleAt },
                channelId: 'foco_finance_alerts',
                smallIcon: 'ic_stat_icon',
                extra: { actionLink: '/tasks' }
              }
            ]
          });
        }
      }
    } catch (e) {
      console.error("Erro ao agendar alarmes de tarefas:", e);
    }
  }, [tasks]);

  const initNotifications = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;

    try {
      const platform = Capacitor.getPlatform();
      const isWeb = platform === 'web';

      if (!isWeb && !channelCreatedRef.current) {
        const perm = await LocalNotifications.checkPermissions();
        if (perm.display !== 'granted') await LocalNotifications.requestPermissions();
        await createChannelSafe();
      }

      const prefs: UserPreferences = {
        notifyDebts: Boolean(settings?.notifyDebts),
        notifyGoals: Boolean(settings?.notifyGoals),
        notifyScore: Boolean(settings?.notifyScore),
        notifyPromos: Boolean(settings?.notifyPromos),
        notificationLevel: settings?.notificationLevel || 'normal',
        debtNotifyMode: settings?.debtNotifyMode || 'all',
        quietHoursStart: settings?.quietHoursStart || '22:00',
        quietHoursEnd: settings?.quietHoursEnd || '08:00',
        muteUntil: settings?.muteUntil || null
      };

      let approved: NotificationEvent[] = [];
      try {
        approved = await NotificationEngine.processCandidates(prefs);
      } catch (e) { return; }

      if (!approved.length) return;

      for (const note of approved) {
        if (isWeb) {
          toast(note.title, {
            description: note.body,
            action: note.actionLink ? { label: 'Ver', onClick: () => navigate(note.actionLink!) } : undefined,
            duration: 6000
          });
        } else {
          await LocalNotifications.schedule({
            notifications: [{
              id: generateIdNum(note.id),
              title: note.title,
              body: note.body,
              schedule: { at: new Date(Date.now() + 1000) },
              channelId: 'foco_finance_alerts',
              smallIcon: 'ic_stat_icon',
              extra: { actionLink: note.actionLink || null }
            }]
          });
        }
        await NotificationEngine.markAsSent(note);
      }
    } finally {
      runningRef.current = false;
    }
  }, [settings, navigate, createChannelSafe]);

  useEffect(() => {
    initNotifications();
  }, [initNotifications]);

  // ✅ ESCUTA MUDANÇAS NAS TAREFAS PARA REAGENDAR ALARMES
  useEffect(() => {
    scheduleTaskAlarms();
  }, [scheduleTaskAlarms]);

  useEffect(() => {
    if (Capacitor.getPlatform() !== 'web') return;
    const handler = (e: Event) => {
      const ce = e as CustomEvent<NotificationEvent>;
      const note = ce?.detail;
      if (!note) return;
      toast(note.title, {
        description: note.body,
        action: note.actionLink ? { label: 'Ver', onClick: () => navigate(note.actionLink!) } : undefined
      });
    };
    window.addEventListener('foco:notification', handler);
    return () => window.removeEventListener('foco:notification', handler);
  }, [navigate]);

  return { initNotifications };
}

function generateIdNum(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash << 5) - hash + id.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
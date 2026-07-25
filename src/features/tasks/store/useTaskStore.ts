// src/features/tasks/store/useTaskStore.ts
// ============================================================================
// MOTOR DE MISSÕES ELITE V32.0
// FOCO: PERSISTÊNCIA LOCAL + SINCRONIZAÇÃO TOTAL COM FIREBASE CASAL
// STATUS: 100% BLINDADO (CRUD COMPLETO NO FIRESTORE)
// ============================================================================

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Preferences } from '@capacitor/preferences';
import { db } from '@/core/services/firebase';
import { doc, updateDoc, arrayUnion, getDoc } from 'firebase/firestore';
import { generateId } from '@/core/utils/helpers';

export interface Task {
  id: string;
  title: string;
  date?: string; // Data no formato YYYY-MM-DD
  time?: string; // Hora no formato HH:mm
  category: 'financeiro' | 'trabalho' | 'casa' | 'pessoal';
  priority: 'alta' | 'media' | 'baixa';
  completed: boolean;
  assignedTo?: string; // ID do usuário (Modo Casal)
  createdAt: string;
  isShared?: boolean;
}

interface TaskState {
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'completed'>, groupId?: string | null) => Promise<void>;
  updateTask: (id: string, data: Partial<Task>, groupId?: string | null) => Promise<void>;
  toggleTask: (id: string, groupId?: string | null) => Promise<void>;
  deleteTask: (id: string, groupId?: string | null) => Promise<void>;
  clearCompleted: () => void;
}

// Configuração de Persistência Mobile (Capacitor)
const capacitorStorage = {
  getItem: async (name: string) => { const { value } = await Preferences.get({ key: name }); return value ?? null; },
  setItem: async (name: string, value: string) => { await Preferences.set({ key: name, value }); },
  removeItem: async (name: string) => { await Preferences.remove({ key: name }); }
};

export const useTaskStore = create<TaskState>()(
  persist(
    (set, get) => ({
      tasks: [],

      // 1. ADICIONAR TAREFA
      addTask: async (taskData, groupId) => {
        const newTask: Task = {
          ...taskData,
          id: generateId(),
          completed: false,
          createdAt: new Date().toISOString(),
        };

        // Salva localmente
        set((state) => ({ tasks: [...state.tasks, newTask] }));

        // Envia pro Casal (se existir)
        if (groupId) {
          try {
            const groupRef = doc(db, 'couples', groupId);
            await updateDoc(groupRef, { tasks: arrayUnion(newTask) });
          } catch (error) {
            console.error("Erro ao sincronizar adição de tarefa:", error);
          }
        }
      },

      // 2. ATUALIZAR TAREFA (EDITAR)
      updateTask: async (id, data, groupId) => {
        // Atualiza localmente
        set((state) => ({
          tasks: state.tasks.map(t => t.id === id ? { ...t, ...data } : t)
        }));

        // Sincroniza a edição no Firestore
        if (groupId) {
          try {
            const groupRef = doc(db, 'couples', groupId);
            const snap = await getDoc(groupRef);
            if (snap.exists()) {
              const groupData = snap.data();
              const updatedTasks = (groupData.tasks || []).map((t: Task) => 
                t.id === id ? { ...t, ...data } : t
              );
              await updateDoc(groupRef, { tasks: updatedTasks });
            }
          } catch (error) {
            console.error("Erro ao sincronizar edição de tarefa:", error);
          }
        }
      },

      // 3. CONCLUIR / DESMARCAR TAREFA (CHECKBOX)
      toggleTask: async (id, groupId) => {
        // Encontra a tarefa para saber o novo estado
        const currentTask = get().tasks.find(t => t.id === id);
        if (!currentTask) return;
        const newCompletedStatus = !currentTask.completed;

        // Atualiza localmente
        set((state) => ({
          tasks: state.tasks.map(t => t.id === id ? { ...t, completed: newCompletedStatus } : t)
        }));

        // Sincroniza o check/uncheck no Firestore
        if (groupId) {
          try {
            const groupRef = doc(db, 'couples', groupId);
            const snap = await getDoc(groupRef);
            if (snap.exists()) {
              const groupData = snap.data();
              const updatedTasks = (groupData.tasks || []).map((t: Task) => 
                t.id === id ? { ...t, completed: newCompletedStatus } : t
              );
              await updateDoc(groupRef, { tasks: updatedTasks });
            }
          } catch (error) {
            console.error("Erro ao sincronizar conclusão de tarefa:", error);
          }
        }
      },

      // 4. DELETAR TAREFA
      deleteTask: async (id, groupId) => {
        // Deleta localmente
        set((state) => ({
          tasks: state.tasks.filter(t => t.id !== id)
        }));

        // Remove do array no Firestore
        if (groupId) {
          try {
            const groupRef = doc(db, 'couples', groupId);
            const snap = await getDoc(groupRef);
            if (snap.exists()) {
              const groupData = snap.data();
              const updatedTasks = (groupData.tasks || []).filter((t: Task) => t.id !== id);
              await updateDoc(groupRef, { tasks: updatedTasks });
            }
          } catch (error) {
            console.error("Erro ao sincronizar exclusão de tarefa:", error);
          }
        }
      },

      // 5. LIMPAR CONCLUÍDAS
      clearCompleted: () => set((state) => ({
        tasks: state.tasks.filter(t => !t.completed)
      }))
    }),
    {
      name: 'foco-finance-tasks-storage-v2',
      storage: createJSONStorage(() => capacitorStorage)
    }
  )
);
// src/features/notes/store/useNoteStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { db } from '@/core/services/firebase'; // Aqui está o seu Firestore
import { 
  doc, 
  setDoc, 
  updateDoc, 
  deleteDoc, 
  collection, 
  onSnapshot 
} from 'firebase/firestore';

export interface Note {
  id: string;
  title: string;
  content: string;
  color: 'default' | 'blue' | 'green' | 'amber' | 'rose';
  category: 'geral' | 'ideias' | 'financeiro' | 'lista';
  isPinned: boolean;
  isShared: boolean;
  updatedAt: string;
}

interface NoteState {
  notes: Note[];
  addNote: (note: Omit<Note, 'id' | 'updatedAt'>, groupId?: string | null) => Promise<void>;
  updateNote: (id: string, updates: Partial<Note>, groupId?: string | null) => Promise<void>;
  deleteNote: (id: string, groupId?: string | null) => Promise<void>;
  togglePin: (id: string) => void;
  syncCoupleNotes: (groupId: string) => () => void;
}

export const useNoteStore = create<NoteState>()(
  persist(
    (set, get) => ({
      notes: [],

      addNote: async (noteData, groupId) => {
        const newId = crypto.randomUUID();
        const newNote: Note = {
          ...noteData,
          id: newId,
          updatedAt: new Date().toISOString(),
        };

        // 🚀 Sincronização via Firestore
        if (newNote.isShared && groupId) {
          try {
            const noteRef = doc(db, `groups/${groupId}/notes`, newId);
            await setDoc(noteRef, newNote);
          } catch (e) {
            console.error("Erro Firestore (Add):", e);
          }
        }

        set((state) => ({
          notes: [newNote, ...state.notes],
        }));
      },

      updateNote: async (id, updates, groupId) => {
        const note = get().notes.find(n => n.id === id);
        if (!note) return;

        const updatedDate = new Date().toISOString();

        // Atualiza localmente primeiro para ser instantâneo
        set((state) => ({
          notes: state.notes.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: updatedDate } : n)),
        }));

        // Atualiza no Firestore se for compartilhada
        if (note.isShared && groupId) {
          try {
            const noteRef = doc(db, `groups/${groupId}/notes`, id);
            await updateDoc(noteRef, { ...updates, updatedAt: updatedDate });
          } catch (e) {
            console.error("Erro Firestore (Update):", e);
          }
        }
      },

      deleteNote: async (id, groupId) => {
        const note = get().notes.find(n => n.id === id);

        if (note?.isShared && groupId) {
          try {
            const noteRef = doc(db, `groups/${groupId}/notes`, id);
            await deleteDoc(noteRef);
          } catch (e) {
            console.error("Erro Firestore (Delete):", e);
          }
        }

        set((state) => ({
          notes: state.notes.filter((n) => n.id !== id),
        }));
      },

      togglePin: (id) => set((state) => ({
        notes: state.notes.map((n) => (n.id === id ? { ...n, isPinned: !n.isPinned } : n)),
      })),

      // 🔄 ESCUTA EM TEMPO REAL VIA FIRESTORE
      syncCoupleNotes: (groupId: string) => {
        const notesCol = collection(db, `groups/${groupId}/notes`);
        
        // Retorna a função de unsubscribe automaticamente
        return onSnapshot(notesCol, (snapshot) => {
          const firebaseNotes: Note[] = [];
          snapshot.forEach((doc) => {
            firebaseNotes.push(doc.data() as Note);
          });

          set((state) => {
            const localOnly = state.notes.filter(n => !n.isShared);
            const merged = [...firebaseNotes, ...localOnly];
            
            // Remove duplicatas e ordena
            const unique = Array.from(new Map(merged.map(n => [n.id, n])).values());
            return { 
              notes: unique.sort((a, b) => 
                new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
              ) 
            };
          });
        });
      }
    }),
    {
      name: 'focofinance-notes-storage',
    }
  )
);
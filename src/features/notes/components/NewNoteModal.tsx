// src/features/notes/components/NewNoteModal.tsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Pin, Share2, Type, Lock } from 'lucide-react';
import { useNoteStore, Note } from '../store/useNoteStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

interface NewNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  editNote?: Note | null; // ✅ Prop para suportar edição
}

const colors = [
  { id: 'default', bg: 'bg-muted', border: 'border-border' },
  { id: 'blue', bg: 'bg-blue-500/20', border: 'border-blue-500/50' },
  { id: 'green', bg: 'bg-emerald-500/20', border: 'border-emerald-500/50' },
  { id: 'amber', bg: 'bg-amber-500/20', border: 'border-amber-500/50' },
  { id: 'rose', bg: 'bg-rose-500/20', border: 'border-rose-500/50' },
] as const;

export function NewNoteModal({ isOpen, onClose, editNote }: NewNoteModalProps) {
  const { addNote, updateNote } = useNoteStore();
  const { activeGroupId } = useCoupleStore();

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [color, setColor] = useState<Note['color']>('default');
  const [category, setCategory] = useState<Note['category']>('geral');
  const [isPinned, setIsPinned] = useState(false);
  const [isShared, setIsShared] = useState(false);

  // ✅ Efeito para carregar os dados se for uma edição ou limpar se for nova
  useEffect(() => {
    if (editNote && isOpen) {
      setTitle(editNote.title);
      setContent(editNote.content);
      setColor(editNote.color);
      setCategory(editNote.category);
      setIsPinned(editNote.isPinned);
      setIsShared(editNote.isShared);
    } else if (isOpen) {
      setTitle('');
      setContent('');
      setColor('default');
      setCategory('geral');
      setIsPinned(false);
      setIsShared(false);
    }
  }, [editNote, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim()) return;

    try {
      if (editNote) {
        await updateNote(editNote.id, { title, content, color, category, isPinned, isShared }, activeGroupId);
        toast.success('Nota atualizada!');
      } else {
        await addNote({ title, content, color, category, isPinned, isShared }, activeGroupId);
        toast.success('Nota criada!');
      }
      onClose();
    } catch (error) {
      toast.error('Erro ao salvar nota.');
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-[9998]"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 50 }}
            className="fixed bottom-28 left-4 right-4 z-[9999] bg-background border border-border rounded-[32px] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-black text-foreground uppercase tracking-widest flex items-center gap-2">
                <Type size={18} className="text-primary" /> 
                {editNote ? 'Editar Nota' : 'Nova Nota'}
              </h2>
              <button onClick={onClose} className="p-2 bg-muted rounded-full text-muted-foreground">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex items-center gap-3 bg-muted/30 p-1 rounded-2xl border border-border/50">
                <input
                  type="text"
                  placeholder="Título..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="flex-1 bg-transparent p-3 text-sm font-black uppercase tracking-tight outline-none"
                />
                <button
                  type="button"
                  onClick={() => setIsPinned(!isPinned)}
                  className={cn(
                    "p-3 rounded-xl transition-all",
                    isPinned ? "bg-primary text-black" : "text-muted-foreground"
                  )}
                >
                  <Pin size={18} className={isPinned ? "" : "rotate-45"} />
                </button>
              </div>

              <textarea
                placeholder="Escreva algo..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                className="w-full bg-muted/20 border border-border rounded-2xl p-4 text-sm font-medium outline-none transition-all resize-none"
              />

              <div className="flex justify-between items-center bg-muted/20 p-3 rounded-2xl border border-border/50">
                <span className="text-[10px] font-black uppercase text-muted-foreground ml-1">Cor do Card</span>
                <div className="flex gap-2">
                  {colors.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setColor(c.id as any)}
                      className={cn(
                        "w-6 h-6 rounded-full border-2 transition-all",
                        c.bg,
                        color === c.id ? "scale-125 border-white" : "border-transparent"
                      )}
                    />
                  ))}
                </div>
              </div>

              <div className="flex gap-2">
                 <select 
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="flex-1 bg-muted border border-border rounded-xl p-3 text-[10px] font-black uppercase outline-none"
                 >
                    <option value="geral">Geral</option>
                    <option value="ideias">Ideias</option>
                    <option value="financeiro">Financeiro</option>
                    <option value="lista">Lista</option>
                 </select>

                 <button
                  type="button"
                  disabled={!activeGroupId}
                  onClick={() => setIsShared(!isShared)}
                  className={cn(
                    "px-4 rounded-xl border flex items-center gap-2 transition-all",
                    isShared ? "bg-pink-500/10 border-pink-500/50 text-pink-500" : "bg-muted border-border text-muted-foreground",
                    !activeGroupId && "opacity-50 grayscale cursor-not-allowed"
                  )}
                >
                  {activeGroupId ? <Share2 size={16} /> : <Lock size={14} />}
                  <span className="text-[10px] font-black uppercase">Casal</span>
                </button>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-primary text-black rounded-2xl font-black uppercase tracking-widest shadow-lg active:scale-95 transition-all"
              >
                {editNote ? 'Salvar Alterações' : 'Guardar Nota'}
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
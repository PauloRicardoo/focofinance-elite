// src/features/tasks/components/NewTaskModal.tsx
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, Clock, AlertCircle } from 'lucide-react';
import { useTaskStore, Task } from '../store/useTaskStore';
import { cn } from '@/lib/utils';

interface NewTaskModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NewTaskModal({ isOpen, onClose }: NewTaskModalProps) {
  const addTask = useTaskStore((state) => state.addTask);
  
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<Task['category']>('pessoal');
  const [priority, setPriority] = useState<Task['priority']>('media');
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    addTask({
      title,
      category,
      priority,
      date: date || undefined,
      time: time || undefined,
    });

    setTitle('');
    setCategory('pessoal');
    setPriority('media');
    setDate('');
    setTime('');
    onClose();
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
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998]"
          />

          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.9 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            // ✅ AJUSTE DE POSIÇÃO: bottom-28 para ficar bem acima do BottomNav
            // ✅ DESIGN: left-4 e right-4 com rounded-3xl para o efeito "Floating Card"
            className="fixed bottom-28 left-4 right-4 z-[9999] bg-background border border-border rounded-3xl p-6 shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-foreground uppercase tracking-tight">Nova Missão</h2>
              <button onClick={onClose} className="p-2 bg-muted rounded-full text-muted-foreground hover:text-foreground transition-all">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <input
                  type="text"
                  placeholder="O que precisa ser feito?"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                  className="w-full bg-transparent border-b-2 border-border focus:border-primary text-foreground text-lg font-bold p-2 outline-none transition-all placeholder:text-muted-foreground/30"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="glass-card p-3 border border-border rounded-xl">
                  <label className="flex items-center gap-1.5 text-[10px] font-black text-muted-foreground uppercase mb-2">
                    <Calendar size={12} /> Data
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full bg-transparent text-sm text-foreground font-bold outline-none [color-scheme:dark]"
                  />
                </div>
                <div className="glass-card p-3 border border-border rounded-xl">
                  <label className="flex items-center gap-1.5 text-[10px] font-black text-muted-foreground uppercase mb-2">
                    <Clock size={12} /> Hora
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="w-full bg-transparent text-sm text-foreground font-bold outline-none [color-scheme:dark]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-muted-foreground uppercase mb-2 block">Categoria</label>
                <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                  {(['financeiro', 'trabalho', 'casa', 'pessoal'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={cn(
                        "px-4 py-2 rounded-xl text-xs font-bold uppercase transition-all whitespace-nowrap",
                        category === cat ? "bg-primary text-black" : "glass-card border border-border text-muted-foreground"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-[10px] font-black text-muted-foreground uppercase mb-2">
                  <AlertCircle size={12} /> Prioridade
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['baixa', 'media', 'alta'] as const).map((pri) => (
                    <button
                      key={pri}
                      type="button"
                      onClick={() => setPriority(pri)}
                      className={cn(
                        "py-2 rounded-xl text-xs font-bold uppercase transition-all",
                        priority === pri && pri === 'alta' ? "bg-red-500/20 text-red-500 border border-red-500/50" :
                        priority === pri && pri === 'media' ? "bg-amber-500/20 text-amber-500 border border-amber-500/50" :
                        priority === pri && pri === 'baixa' ? "bg-emerald-500/20 text-emerald-500 border border-emerald-500/50" :
                        "glass-card border border-border text-muted-foreground"
                      )}
                    >
                      {pri}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!title.trim()}
                className="w-full py-4 bg-primary text-black rounded-2xl font-black uppercase tracking-widest mt-4 active:scale-95 transition-all disabled:opacity-50"
              >
                Salvar Missão
              </button>
            </form>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
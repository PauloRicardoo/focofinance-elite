// src/pages/NotesPage.tsx
// ============================================================================
// CÉREBRO DIGITAL ELITE V30.0 — MASONRY GRID (PC & MOBILE)
// FOCO: MURAL DE NOTAS FLUIDO, NOVO BOTÃO INTEGRADO AO GRID (SEM FAB)
// ============================================================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, Plus, Search, Pin, Trash2, Copy, Sparkles, BrainCircuit } from 'lucide-react';
import { useNoteStore, Note } from '@/features/notes/store/useNoteStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { NewNoteModal } from '@/features/notes/components/NewNoteModal';
import { cn } from '@/lib/utils';
import { toast } from 'sonner'; 
import { playClick, playSound } from '@/lib/sounds'; 

// Configuração de Cores Premium (Adapta ao Light/Dark)
const colorConfig = {
  default: 'bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/10 text-foreground',
  blue: 'bg-blue-500/10 border-blue-500/20 text-blue-500 dark:text-blue-400',
  green: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400',
  amber: 'bg-amber-500/10 border-amber-500/20 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-500/10 border-rose-500/20 text-rose-600 dark:text-rose-400',
};

export default function NotesPage() {
  const navigate = useNavigate();
  const { notes, deleteNote, togglePin } = useNoteStore();
  const { activeGroupId } = useCoupleStore();
  
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'todos' | Note['category']>('todos');
  
  // ESTADOS PARA O MODAL
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [noteToEdit, setNoteToEdit] = useState<Note | null>(null);

  const handleOpenEdit = (note: Note) => {
    playClick(); 
    setNoteToEdit(note);
    setIsModalOpen(true);
  };

  const handleOpenCreate = () => {
    playClick(); 
    setNoteToEdit(null);
    setIsModalOpen(true);
  };

  const filteredNotes = notes.filter(note => {
    const matchesSearch = note.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          note.content.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'todos' || note.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const pinnedNotes = filteredNotes.filter(n => n.isPinned);
  const otherNotes = filteredNotes.filter(n => !n.isPinned);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    playSound('success'); 
    toast.success('Copiado para a área de transferência!');
  };

  return (
    // 🔥 MUDANÇA 1: Removido o max-w-md para a tela expandir livremente no PC
    <div className="min-h-screen bg-background p-4 lg:p-8 pb-32 animate-in fade-in duration-500 max-w-[1600px] mx-auto">
      
      {/* HEADER ELITE (Responsivo) */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between mb-8 pt-4 gap-6">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => { playClick(); navigate(-1); }} 
            className="flex items-center justify-center w-12 h-12 lg:w-14 lg:h-14 bg-black/5 dark:bg-white/5 rounded-[18px] border border-black/10 dark:border-white/10 hover:bg-primary hover:text-black hover:border-primary transition-all text-primary shrink-0"
          >
            <ArrowLeft size={24} strokeWidth={2.5} />
          </button>
          <div>
            <h1 className="text-3xl lg:text-4xl font-black text-foreground uppercase italic tracking-tighter flex items-center gap-3">
              <BrainCircuit className="text-primary hidden lg:block" size={32} /> Cérebro Digital
            </h1>
            <p className="text-[10px] lg:text-xs font-black uppercase text-muted-foreground tracking-widest mt-1">Armazenamento Rápido</p>
          </div>
        </div>

        {/* BUSCA E FILTROS ALINHADOS AO TOPO NO PC */}
        <div className="flex-1 w-full lg:max-w-2xl space-y-3">
          <div className="relative group">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Pesquisar insights..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-[20px] py-4 lg:py-5 pl-12 pr-5 text-sm font-bold text-foreground outline-none focus:border-primary transition-all placeholder:text-muted-foreground shadow-inner"
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide px-1">
            {['todos', 'ideias', 'financeiro', 'lista', 'geral'].map((cat) => (
              <button
                key={cat}
                onClick={() => { playClick(); setSelectedCategory(cat as any); }}
                className={cn(
                  "px-5 py-2.5 rounded-[16px] text-[10px] font-black uppercase tracking-[0.2em] border transition-all whitespace-nowrap lg:hover:-translate-y-0.5",
                  selectedCategory === cat 
                    ? "bg-primary text-black border-primary shadow-[0_5px_15px_rgba(var(--primary),0.3)]" 
                    : "bg-background text-muted-foreground border-black/10 dark:border-white/10 hover:text-foreground"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* SEÇÃO FIXADOS */}
      {pinnedNotes.length > 0 && (
        <div className="mb-10">
          <h2 className="text-[10px] font-black text-primary uppercase tracking-[0.2em] mb-4 flex items-center gap-2 pl-1">
            <Pin size={12} className="rotate-45" /> Fixados no Topo
          </h2>
          {/* 🔥 MUDANÇA 2: Grid Múltiplo Responsivo (2 no celular, 3 no Tablet, 5 no PC) */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 lg:gap-4">
            <AnimatePresence>
              {pinnedNotes.map((note) => (
                <NoteCard 
                  key={note.id} 
                  note={note} 
                  onTogglePin={(id) => { playClick(); togglePin(id); }} 
                  onDelete={(id) => { playSound('delete' as any); deleteNote(id, activeGroupId); }} 
                  onCopy={copyToClipboard}
                  onEdit={() => handleOpenEdit(note)}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      {/* TODAS AS NOTAS E BOTÃO INLINE */}
      <div>
        <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] mb-4 pl-1">Arquivo Geral</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3 lg:gap-4">
          
          {/* 🔥 MUDANÇA 3: Botão "Nova Nota" integrado ao Grid (Substitui o FAB flutuante chato) */}
          <button
            onClick={handleOpenCreate}
            className="group p-5 rounded-[24px] border border-dashed border-primary/40 bg-primary/5 hover:bg-primary/10 transition-all min-h-[160px] flex flex-col items-center justify-center text-primary active:scale-95 shadow-inner cursor-pointer"
          >
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
              <Plus size={24} strokeWidth={3} />
            </div>
            <span className="text-[10px] font-black uppercase tracking-widest">Nova Anotação</span>
          </button>

          {otherNotes.map((note) => (
            <NoteCard 
              key={note.id} 
              note={note} 
              onTogglePin={(id) => { playClick(); togglePin(id); }} 
              onDelete={(id) => { playSound('delete' as any); deleteNote(id, activeGroupId); }} 
              onCopy={copyToClipboard}
              onEdit={() => handleOpenEdit(note)}
            />
          ))}
          
        </div>

        {filteredNotes.length === 0 && (
          <div className="text-center py-20 mt-4 opacity-40 bg-black/5 dark:bg-white/5 rounded-[36px] border border-dashed border-black/10 dark:border-white/10 col-span-full">
            <Sparkles className="mx-auto mb-4 text-muted-foreground" size={40} strokeWidth={1.5} />
            <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">Mente Vazia</p>
          </div>
        )}
      </div>

      <NewNoteModal 
        isOpen={isModalOpen} 
        onClose={() => { playClick(); setIsModalOpen(false); }} 
        editNote={noteToEdit} 
      />
    </div>
  );
}

// ============================================================================
// 🧱 COMPONENTE DE CARD DE NOTA
// ============================================================================

function NoteCard({ note, onTogglePin, onDelete, onCopy, onEdit }: { 
  note: Note, 
  onTogglePin: (id: string) => void, 
  onDelete: (id: string) => void,
  onCopy: (text: string) => void,
  onEdit: () => void
}) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      className={cn(
        "relative p-4 lg:p-5 rounded-[24px] border min-h-[160px] lg:min-h-[180px] flex flex-col justify-between cursor-pointer active:scale-95 transition-all shadow-sm hover:shadow-lg lg:hover:-translate-y-1", 
        colorConfig[note.color]
      )}
      onClick={onEdit}
    >
      <div>
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-black text-xs lg:text-sm uppercase tracking-tight truncate pr-6">{note.title}</h3>
          <button 
            onClick={(e) => { e.stopPropagation(); onTogglePin(note.id); }} 
            className={cn("absolute top-4 lg:top-5 right-4 transition-colors", note.isPinned ? "text-primary" : "text-foreground/30 hover:text-foreground")}
          >
            <Pin size={14} strokeWidth={3} className={note.isPinned ? "" : "rotate-45"} />
          </button>
        </div>
        <p className="text-[10px] lg:text-[11px] font-medium opacity-90 line-clamp-4 leading-relaxed mix-blend-luminosity">{note.content}</p>
      </div>
      
      <div className="flex justify-between items-center mt-4 pt-3 border-t border-black/10 dark:border-white/10">
        <span className="text-[8px] font-black opacity-60 uppercase tracking-widest bg-black/10 dark:bg-white/10 px-2 py-0.5 rounded-md">{note.category}</span>
        <div className="flex gap-1">
          <button 
            onClick={(e) => { e.stopPropagation(); onCopy(note.content); }} 
            className="p-1.5 hover:text-primary transition-colors text-foreground/50 hover:bg-black/5 dark:hover:bg-white/5 rounded-lg"
          >
            <Copy size={14} />
          </button>
          <button 
            onClick={(e) => { e.stopPropagation(); if(confirm('Apagar esta anotação permanentemente?')) onDelete(note.id); }} 
            className="p-1.5 hover:text-red-500 transition-colors text-foreground/50 hover:bg-red-500/10 rounded-lg"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
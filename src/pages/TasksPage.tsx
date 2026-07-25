// src/pages/TasksPage.tsx
// ============================================================================
// MISSÕES ELITE V33.0 — DASHBOARD DE PRODUTIVIDADE (PC & MOBILE)
// FOCO: GRID DUPLO NO PC, ACESSO DIRETO A TROFÉUS E HITBOXES PRECISOS
// ============================================================================

import { Switch } from '@/components/ui/switch';
import { useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { 
  ArrowLeft, Plus, Search, CheckCircle2,
  Trash2, Calendar, Target, ChevronRight,  
  Flag, Tag, Sparkles, Clock, AlertCircle,
  Share2, Lock, LayoutList, X, Check, Flame, Trophy, Activity
} from 'lucide-react';

// STORES E UTILS
import { useTaskStore, Task } from '@/features/tasks/store/useTaskStore';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { getDaysUntil, formatDateShort } from '@/core/utils/helpers';
import { playClick, playSound } from '@/lib/sounds'; 
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

// ============================================================================
// CONFIGURAÇÕES DE INTERFACE E CONSTANTES
// ============================================================================

const CATEGORIES = ['pessoal', 'trabalho', 'urgente', 'financeiro', 'casa'] as const;

const PRIORITY_LEVELS = [
  { id: 'baixa', label: 'Baixa', color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20', icon: Clock },
  { id: 'media', label: 'Média', color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20', icon: AlertCircle },
  { id: 'alta', label: 'Alta', color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20', icon: Flame },
] as const;

interface TaskFormData {
  title: string;
  category: Task['category'];
  priority: Task['priority'];
  date: string;
  isShared: boolean;
}

export default function TasksPage() {
  const navigate = useNavigate();
  
  // --- CONSUMO DE STORES ---
  const { tasks, addTask, updateTask, deleteTask, toggleTask } = useTaskStore();
  const { activeGroupId } = useCoupleStore();
  const { addXP, user } = useFinanceStore();

  // --- ESTADOS DE CONTROLE DE UI ---
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<'todas' | Task['category']>('todas');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // --- ESTADOS DO FORMULÁRIO ---
  const [formData, setFormData] = useState<TaskFormData>({
    title: '',
    category: 'pessoal',
    priority: 'media',
    date: '',
    isShared: false
  });

  // ============================================================================
  // 🧠 MOTOR DE PROCESSAMENTO DE DADOS
  // ============================================================================
  const filteredTasks = useMemo(() => {
    return tasks.filter(task => {
      const matchSearch = task.title.toLowerCase().includes(searchTerm.toLowerCase());
      const matchCat = activeCategory === 'todas' || task.category === activeCategory;
      return matchSearch && matchCat;
    }).sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      
      const weights = { alta: 3, media: 2, baixa: 1 };
      if (weights[a.priority] !== weights[b.priority]) {
        return weights[b.priority] - weights[a.priority];
      }

      const dateA = a.date ? new Date(a.date).getTime() : Infinity;
      const dateB = b.date ? new Date(b.date).getTime() : Infinity;
      return dateA - dateB;
    });
  }, [tasks, searchTerm, activeCategory]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    // Distribuição para o PC
    const byCategory: Record<string, number> = {};
    tasks.forEach(t => { if(!t.completed) byCategory[t.category] = (byCategory[t.category] || 0) + 1; });

    return { total, completed, pending, percent, byCategory };
  }, [tasks]);

  // ============================================================================
  // 🕹️ HANDLERS DE AÇÃO
  // ============================================================================
  
  const handleOpenCreate = useCallback(() => {
    playClick();
    setEditingTask(null);
    setFormData({
      title: '',
      category: 'pessoal',
      priority: 'media',
      date: new Date().toISOString().split('T')[0],
      isShared: false
    });
    setIsModalOpen(true);
  }, []);

  const handleOpenEdit = useCallback((task: Task) => {
    playClick();
    setEditingTask(task);
    setFormData({
      title: task.title,
      category: task.category,
      priority: task.priority,
      date: task.date ? task.date.split('T')[0] : '',
      isShared: !!task.isShared
    });
    setIsModalOpen(true);
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      playSound('error' as any);
      return toast.error("A missão precisa de um nome válido.");
    }

    let finalDateISO = '';
    if (formData.date) {
      const d = new Date(formData.date);
      d.setMinutes(d.getMinutes() + d.getTimezoneOffset());
      finalDateISO = d.toISOString();
    } else {
      finalDateISO = new Date().toISOString();
    }

    const payload = { ...formData, date: finalDateISO };

    try {
      if (editingTask) {
        await updateTask(editingTask.id, payload, activeGroupId);
        toast.success("Missão atualizada!");
      } else {
        await addTask(payload, activeGroupId);
        toast.success("Nova missão no radar!");
      }
      playSound('success');
      setIsModalOpen(false);
    } catch (e) {
      toast.error("Erro ao salvar dados.");
    }
  };

  const handleToggle = async (id: string) => {
    playClick();
    const task = tasks.find(t => t.id === id);
    await toggleTask(id, activeGroupId);
    
    if (!task?.completed) {
      addXP(10); 
      
      const remaining = tasks.filter(t => !t.completed && t.id !== id).length;
      if (remaining === 0 && tasks.length > 0) {
        playSound('levelup' as any);
        toast.success("Mural Limpo! Todas missões concluídas. 🎯 +10 XP");
      } else {
        playSound('success');
        toast.success("Objetivo Concluído! +10 XP", {
          icon: <Sparkles className="text-yellow-500" />
        });
      }
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Deseja abortar esta missão permanentemente?")) {
      await deleteTask(id, activeGroupId);
      playSound('delete' as any);
      toast.success("Missão removida do sistema.");
    }
  };

  // ============================================================================
  // 🖼️ RENDERIZAÇÃO DA PÁGINA (Layout Flexível PC/Mobile)
  // ============================================================================
  return (
    <div className="min-h-screen bg-background pb-32 max-w-md lg:max-w-6xl mx-auto flex flex-col lg:flex-row gap-8 lg:pt-8 px-4 lg:px-8 animate-in fade-in duration-500">
      
      {/* ========================================================= */}
      {/* COLUNA ESQUERDA (PC) / CONTEÚDO PRINCIPAL (MOBILE) */}
      {/* ========================================================= */}
      <div className="flex-1 w-full space-y-6">
        
        {/* HEADER ELITE */}
        <header className="pt-6 lg:pt-0 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 min-w-0">
              <motion.button 
                whileTap={{ scale: 0.9 }}
                onClick={() => { playClick(); navigate(-1); }} 
                className="w-12 h-12 flex items-center justify-center bg-black/5 dark:bg-white/5 border border-black/10 dark:border-white/10 rounded-[18px] text-primary shadow-sm shrink-0 lg:hidden"
              >
                <ArrowLeft size={24} strokeWidth={2.5} />
              </motion.button>
              
              <div className="min-w-0">
                <h1 className="text-2xl sm:text-3xl font-black text-foreground uppercase italic tracking-tighter truncate flex items-center gap-2">
                  <Target className="text-primary hidden lg:block" size={28} strokeWidth={2.5} /> Missões
                </h1>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <div className="px-2 py-0.5 bg-primary/10 rounded-md border border-primary/20 shrink-0">
                    <p className="text-[8px] font-black text-primary uppercase tracking-widest">Radar</p>
                  </div>
                  <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest truncate">
                    {stats.pending} Pendentes
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center gap-3 shrink-0">
              {/* Gráfico de Progresso Circular (Visível no Mobile, No PC vai pra lateral) */}
              <div className="relative w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center shrink-0 lg:hidden">
                 <svg viewBox="0 0 80 80" className="w-full h-full transform -rotate-90 drop-shadow-md">
                    <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-black/5 dark:text-white/10" />
                    <motion.circle 
                      cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="6" fill="transparent" 
                      strokeDasharray={219.9}
                      initial={{ strokeDashoffset: 219.9 }}
                      animate={{ strokeDashoffset: 219.9 - (219.9 * stats.percent) / 100 }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className={stats.percent === 100 ? "text-emerald-500" : "text-primary"} 
                      strokeLinecap="round"
                    />
                 </svg>
                 <div className="absolute flex flex-col items-center">
                    <span className={cn("text-[9px] sm:text-[10px] font-black leading-none", stats.percent === 100 ? "text-emerald-500" : "text-foreground")}>{stats.percent}%</span>
                 </div>
              </div>

              {/* BOTÃO + NO CABEÇALHO */}
              <Button 
                onClick={handleOpenCreate} 
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-[18px] bg-primary text-black shadow-lg active:scale-95 transition-all p-0 flex items-center justify-center shrink-0"
              >
                <Plus size={26} strokeWidth={3.5} />
              </Button>
            </div>
          </div>

          {/* BARRA DE BUSCA E FILTROS */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative group flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground group-focus-within:text-primary transition-colors" size={18} />
                <input 
                  type="text" 
                  placeholder="Localizar missão..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full h-14 bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-[20px] pl-12 pr-4 text-sm font-bold text-foreground outline-none focus:border-primary/50 transition-all placeholder:text-muted-foreground"
                />
              </div>

              {/* 🔥 NOVO: Botão de acesso direto aos Troféus no Mobile/Tablet */}
              <Button 
                onClick={() => { playClick(); navigate('/achievements'); }}
                variant="outline" 
                className="h-14 px-5 rounded-[20px] bg-yellow-500/10 text-yellow-500 border-yellow-500/30 hover:bg-yellow-500 hover:text-black transition-all lg:hidden shrink-0"
              >
                <Trophy className="w-5 h-5 mr-2" /> Galeria
              </Button>
            </div>

            <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 px-1">
              {['todas', ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  onClick={() => { playClick(); setActiveCategory(cat as any); }}
                  className={cn(
                    "px-4 py-2.5 rounded-[16px] text-[10px] font-black uppercase tracking-widest border transition-all whitespace-nowrap active:scale-95",
                    activeCategory === cat 
                      ? "bg-primary text-black border-primary shadow-[0_5px_15px_rgba(var(--primary),0.3)]" 
                      : "bg-background border-black/10 dark:border-white/10 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </header>

        {/* LISTAGEM DE MISSÕES */}
        <main className="space-y-8">
          <LayoutGroup>
            
            {/* SEÇÃO: PRIORIDADES ATIVAS */}
            <section className="space-y-4">
              <div className="flex items-center justify-between px-2">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(var(--primary),0.8)]" />
                  <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Prioridades de Campo</h2>
                </div>
              </div>
              
              <div className="space-y-3">
                <AnimatePresence mode="popLayout">
                  {filteredTasks.filter(t => !t.completed).length === 0 ? (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                      className="py-14 text-center bg-black/5 dark:bg-white/5 border border-dashed border-black/10 dark:border-white/10 rounded-[32px] mx-1"
                    >
                      <Sparkles size={36} className="mx-auto mb-3 text-muted-foreground" strokeWidth={1.5} />
                      <p className="text-[11px] font-black uppercase text-muted-foreground tracking-widest">Área limpa.</p>
                    </motion.div>
                  ) : (
                    filteredTasks.filter(t => !t.completed).map(task => (
                      <TaskCardElite 
                        key={task.id} 
                        task={task} 
                        onToggle={() => handleToggle(task.id)}
                        onEdit={() => handleOpenEdit(task)}
                        onDelete={() => handleDelete(task.id)}
                      />
                    ))
                  )}
                </AnimatePresence>
              </div>
            </section>

            {/* SEÇÃO: HISTÓRICO DE CONCLUSÃO */}
            {filteredTasks.some(t => t.completed) && (
              <section className="space-y-4 pt-6 border-t border-black/10 dark:border-white/10">
                <div className="flex items-center gap-2 px-2 opacity-60">
                  <LayoutList size={14} className="text-muted-foreground" />
                  <h2 className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em]">Arquivo de Conquistas</h2>
                </div>
                <div className="space-y-3 opacity-60 hover:opacity-100 transition-opacity">
                  {filteredTasks.filter(t => t.completed).map(task => (
                    <TaskCardElite 
                      key={task.id} 
                      task={task} 
                      onToggle={() => handleToggle(task.id)}
                      onEdit={() => handleOpenEdit(task)}
                      onDelete={() => handleDelete(task.id)}
                    />
                  ))}
                </div>
              </section>
            )}
          </LayoutGroup>
        </main>
      </div>

      {/* ========================================================= */}
      {/* COLUNA DIREITA (PC EXCLUSIVO) - DASHBOARD PRODUTIVIDADE */}
      {/* ========================================================= */}
      <div className="hidden lg:block w-[400px] xl:w-[450px] shrink-0 sticky top-8 h-fit space-y-6">
        
        {/* Painel Mestre de Produtividade */}
        <div className="bg-zinc-900/40 border border-white/5 rounded-[32px] p-6 shadow-xl backdrop-blur-md">
           <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400 flex items-center gap-2 mb-6">
             <Activity size={16} className="text-primary"/> Status de Produtividade
           </h3>

           <div className="flex flex-col items-center justify-center p-6 border-b-4 border-b-primary bg-primary/5 border-white/5 rounded-[24px] mb-6">
             <div className="relative w-32 h-32 flex items-center justify-center mb-4">
                 <svg viewBox="0 0 80 80" className="w-full h-full transform -rotate-90 drop-shadow-lg">
                    <circle cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="6" fill="transparent" className="text-white/5" />
                    <motion.circle 
                      cx="40" cy="40" r="35" stroke="currentColor" strokeWidth="6" fill="transparent" 
                      strokeDasharray={219.9}
                      initial={{ strokeDashoffset: 219.9 }}
                      animate={{ strokeDashoffset: 219.9 - (219.9 * stats.percent) / 100 }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className={stats.percent === 100 ? "text-emerald-500" : "text-primary"} 
                      strokeLinecap="round"
                    />
                 </svg>
                 <div className="absolute flex flex-col items-center">
                    <span className={cn("text-3xl font-black leading-none", stats.percent === 100 ? "text-emerald-500" : "text-white")}>{stats.percent}%</span>
                 </div>
              </div>
              <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Taxa de Conclusão</p>
           </div>

           <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col justify-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-emerald-500/70 mb-1">Concluídas</p>
                  <span className="text-2xl font-black text-emerald-500">{stats.completed}</span>
              </div>
              <div className="flex flex-col justify-center p-4 rounded-2xl bg-zinc-950/50 border border-white/5 text-center">
                  <p className="text-[10px] font-black uppercase tracking-widest text-primary/70 mb-1">Pendentes</p>
                  <span className="text-2xl font-black text-primary">{stats.pending}</span>
              </div>
           </div>
        </div>

        {/* 🔥 NOVO NO PC: Banner de Atalho para Galeria de Troféus */}
        <button 
          onClick={() => { playClick(); navigate('/achievements'); }}
          className="w-full p-6 rounded-[32px] bg-gradient-to-br from-yellow-500/20 to-orange-500/10 border border-yellow-500/30 flex items-center justify-between group lg:hover:-translate-y-1 lg:hover:shadow-[0_10px_30px_rgba(234,179,8,0.2)] transition-all"
        >
          <div className="flex items-center gap-4">
            <div className="p-4 bg-yellow-500 text-black rounded-[20px] shadow-lg shadow-yellow-500/30">
              <Trophy size={28} strokeWidth={2.5} />
            </div>
            <div className="text-left">
              <p className="text-lg font-black text-yellow-500 uppercase tracking-tighter">Sala de Troféus</p>
              <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mt-1">Ver suas conquistas ({user.xp} XP)</p>
            </div>
          </div>
          <ChevronRight size={24} className="text-yellow-500/50 group-hover:text-yellow-500 transition-colors group-hover:translate-x-1" />
        </button>
      </div>

      {/* ============================================================================
          🚀 MODAL DE INSERÇÃO / EDIÇÃO DE TAREFA
          ============================================================================ */}
      <AnimatePresence>
        {isModalOpen && (
          <Modal isOpen={isModalOpen} onClose={() => { playClick(); setIsModalOpen(false); }} title={editingTask ? 'Ajustar Missão' : 'Nova Missão'}>
              <form onSubmit={handleSave} className="space-y-5 py-2">
                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-1">Objetivo Principal</Label>
                  <Input 
                    placeholder="Ex: Pagar fatura..." 
                    value={formData.title} 
                    onChange={(e) => setFormData({...formData, title: e.target.value})}
                    className="h-14 bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-2xl font-bold text-foreground focus:border-primary placeholder:text-muted-foreground"
                    autoFocus
                  />
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-1 flex items-center gap-1.5"><Calendar size={12} className="text-primary"/> Prazo</Label>
                    <Input 
                      type="date" 
                      value={formData.date} 
                      onChange={(e) => setFormData({...formData, date: e.target.value})}
                      className="h-14 bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-2xl font-bold text-foreground focus:border-primary"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-1 flex items-center gap-1.5"><Tag size={12} className="text-primary"/> Setor</Label>
                    <div className="relative">
                      <select 
                        value={formData.category} 
                        onChange={(e) => setFormData({...formData, category: e.target.value as any})}
                        className="w-full h-14 bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 rounded-2xl px-4 text-xs font-bold text-foreground outline-none appearance-none uppercase tracking-widest focus:border-primary"
                      >
                        {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat.toUpperCase()}</option>)}
                      </select>
                      <ChevronRight size={16} className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-primary pointer-events-none" />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-[0.2em] ml-1 flex items-center gap-1.5"><Flag size={12} className="text-primary"/> Urgência</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {PRIORITY_LEVELS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => { playClick(); setFormData({...formData, priority: p.id as any}); }}
                        className={cn(
                          "py-3 rounded-[16px] text-[9px] font-black uppercase tracking-widest border transition-all flex flex-col items-center gap-1.5 active:scale-95",
                          formData.priority === p.id 
                            ? cn(p.bg, p.border, p.color, "shadow-sm scale-105")
                            : "bg-black/5 dark:bg-zinc-950 border-black/10 dark:border-white/5 text-muted-foreground"
                        )}
                      >
                        <p.icon size={16} strokeWidth={2.5} />
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={cn(
                  "flex items-center justify-between p-4 rounded-[20px] border transition-all",
                  activeGroupId ? "bg-pink-500/5 border-pink-500/20 shadow-sm" : "bg-black/5 dark:bg-white/5 border-black/10 dark:border-white/5 opacity-70"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn("p-2.5 rounded-xl transition-all", activeGroupId ? "bg-pink-500/10 text-pink-500 shadow-inner" : "bg-black/10 dark:bg-zinc-800 text-muted-foreground")}>
                      <Share2 size={18} strokeWidth={2.5} />
                    </div>
                    <div>
                      <p className="text-[11px] font-black text-foreground uppercase tracking-widest">Sincronizar</p>
                      <p className="text-[9px] text-muted-foreground font-bold uppercase mt-0.5">
                        {activeGroupId ? 'Compartilhar com parceiro(a)' : 'Modo Casal Desativado'}
                      </p>
                    </div>
                  </div>
                  {activeGroupId ? (
                    <Switch checked={formData.isShared} onCheckedChange={(c) => { playClick(); setFormData({...formData, isShared: c}); }} className="data-[state=checked]:bg-pink-500" />
                  ) : <Lock size={16} className="text-muted-foreground mr-2" />}
                </div>

                <Button type="submit" className="w-full h-16 mt-4 bg-primary text-black rounded-[24px] font-black uppercase tracking-[0.2em] text-sm shadow-[0_10px_20px_rgba(var(--primary),0.3)] transition-all active:scale-95">
                  {editingTask ? 'Salvar Alterações' : 'Iniciar Missão'}
                </Button>
              </form>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// 🧱 COMPONENTE DO CARD DE TAREFA (TASK CARD ELITE)
// ============================================================================

function TaskCardElite({ task, onToggle, onEdit, onDelete }: { 
  task: Task, 
  onToggle: () => void, 
  onEdit: () => void,
  onDelete: () => void 
}) {
  const prio = PRIORITY_LEVELS.find(p => p.id === task.priority) || PRIORITY_LEVELS[1];
  const daysUntil = task.date ? getDaysUntil(task.date) : null;
  const isLate = daysUntil !== null && daysUntil < 0 && !task.completed;

  return (
    <motion.div 
      layout
      initial={{ opacity: 0, scale: 0.95 }} 
      animate={{ opacity: 1, scale: 1 }} 
      exit={{ opacity: 0, scale: 0.9 }}
      className={cn(
        "glass-card group relative flex items-center justify-between p-3.5 sm:p-4 rounded-3xl border transition-all overflow-hidden",
        "active:scale-[0.98] lg:hover:-translate-y-1 lg:hover:shadow-lg cursor-pointer", // Hover Premium PC
        task.completed 
          ? "border-black/5 dark:border-white/5 opacity-60" 
          : "bg-background border-black/10 dark:border-white/10 shadow-sm"
      )}
      onClick={onEdit}
    >
      {!task.completed && (
        <div className={cn("absolute left-0 top-0 bottom-0 w-1.5", prio.color.replace('text-', 'bg-'))} />
      )}

      <div className="flex items-center gap-3 sm:gap-4 flex-1 pl-3">
        <button 
          onClick={(e) => { e.stopPropagation(); onToggle(); }}
          className={cn(
            "w-10 h-10 lg:w-12 lg:h-12 shrink-0 rounded-full border-[3px] flex items-center justify-center transition-all duration-300 shadow-inner", 
            task.completed 
              ? "bg-primary border-primary text-black" 
              : "border-black/20 dark:border-zinc-700 hover:border-primary text-transparent hover:bg-primary/10"
          )}
        >
          {task.completed && <Check size={18} strokeWidth={4} />}
        </button>
        
        <div className="min-w-0 flex-1">
          <p className={cn(
            "text-sm lg:text-base font-black uppercase tracking-tight truncate transition-all pr-2", 
            task.completed ? "line-through text-muted-foreground italic" : "text-foreground"
          )}>
            {task.title}
          </p>
          
          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <div className="px-2 py-0.5 bg-black/5 dark:bg-white/5 rounded border border-black/5 dark:border-white/5">
              <span className="text-[8px] lg:text-[9px] font-black uppercase text-muted-foreground tracking-widest">{task.category}</span>
            </div>
            
            {task.date && (
              <div className={cn(
                "flex items-center gap-1 px-2 py-0.5 rounded",
                task.completed ? "text-muted-foreground bg-black/5 dark:bg-white/5" : isLate ? "text-red-500 bg-red-500/10" : "text-primary bg-primary/10"
              )}>
                <Clock size={10} strokeWidth={3} />
                <span className="text-[8px] lg:text-[9px] font-black uppercase tracking-widest">
                  {daysUntil === 0 ? 'Hoje' : daysUntil === 1 ? 'Amanhã' : isLate ? `Atrasada ${Math.abs(daysUntil)}d` : formatDateShort(task.date)}
                </span>
              </div>
            )}

            {task.isShared && (
               <div className="flex items-center gap-1 text-pink-500 bg-pink-500/10 px-2 py-0.5 rounded">
                 <Share2 size={10} strokeWidth={3} />
                 <span className="text-[8px] lg:text-[9px] font-black uppercase">Casal</span>
               </div>
            )}
            
            {!task.completed && (
              <div className={cn("flex items-center gap-1 px-2 py-0.5 rounded", prio.bg, prio.color)}>
                <prio.icon size={10} strokeWidth={3} />
                <span className="text-[8px] lg:text-[9px] font-black uppercase tracking-widest">{prio.label}</span>
              </div>
            )}
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-1 shrink-0 pr-1">
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(); }} 
          className="p-3 text-zinc-400 hover:text-red-500 hover:bg-red-500/10 rounded-xl transition-all sm:opacity-0 sm:group-hover:opacity-100 opacity-60"
        >
          <Trash2 size={20} />
        </button>
      </div>
    </motion.div>
  );
}
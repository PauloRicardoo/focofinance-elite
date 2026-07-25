// src/components/layout/GlobalFAB.tsx
import { useEffect, useState, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence, useScroll, useMotionValueEvent, useMotionValue } from 'framer-motion';
import { Plus, X, ArrowUpCircle, Camera, ListTodo, StickyNote, DollarSign } from 'lucide-react';
import { cn } from '@/lib/utils';
import { ReceiptScannerModal } from '@/features/finance/components/ReceiptScannerModal';

export function GlobalFAB() {
    const navigate = useNavigate();
    const location = useLocation();
    const fabRef = useRef<HTMLDivElement | null>(null);

    const [isOpen, setIsOpen] = useState(false);
    const [isScannerOpen, setIsScannerOpen] = useState(false);
    const [isFabVisible, setIsFabVisible] = useState(true);

    const hiddenPaths = ['/login', '/onboarding', '/scanner-fullscreen', '/welcome'];
    if (hiddenPaths.includes(location.pathname)) return null;

    const fabX = useMotionValue(0); 
    const fabY = useMotionValue(0);

    // Inicialização segura com verificação de ambiente
    useEffect(() => {
        const initPos = () => {
            if (typeof window === 'undefined') return;
            const saved = localStorage.getItem("fab-pos-v10");
            if (saved) {
                try {
                    const parsed = JSON.parse(saved);
                    fabX.set(parsed.x);
                    fabY.set(parsed.y);
                    return;
                } catch {}
            }
            fabX.set(window.innerWidth - 80);
            fabY.set(window.innerHeight - 200);
        };
        initPos();
    }, [fabX, fabY]);

    const handleDragEnd = () => {
        const x = fabX.get();
        const y = fabY.get();
        localStorage.setItem("fab-pos-v10", JSON.stringify({ x, y }));
    };

    const { scrollY } = useScroll();
    useMotionValueEvent(scrollY, "change", (latest) => {
        const previous = scrollY.getPrevious() ?? 0;
        if (latest > previous && latest > 100 && !isOpen) setIsFabVisible(false);
        else setIsFabVisible(true);
    });

    return (
        <>
            <AnimatePresence>
                {isFabVisible && !isScannerOpen && (
                    <motion.div
                        className="fixed z-[999] touch-none"
                        style={{ x: fabX, y: fabY }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                    >
                        <motion.div
                            ref={fabRef}
                            drag
                            dragMomentum={false}
                            onDragEnd={handleDragEnd}
                            className="relative"
                        >
                            <AnimatePresence>
                                {isOpen && (
                                    <motion.div
                                        initial={{ opacity: 0, scale: 0.5 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.5 }}
                                        className="absolute bottom-16 right-0 flex flex-col gap-3 min-w-[160px] pb-2"
                                    >
                                        {[
                                            { label: 'Nova Renda', icon: ArrowUpCircle, color: 'bg-emerald-500', path: '/income' },
                                            { label: 'Nota Fiscal', icon: Camera, color: 'bg-primary', action: () => setIsScannerOpen(true) },
                                            { label: 'Tarefas', icon: ListTodo, color: 'bg-blue-500', path: '/tasks' },
                                            { label: 'Notas', icon: StickyNote, color: 'bg-amber-500', path: '/notes' },
                                            { label: 'Nova Despesa', icon: DollarSign, color: 'bg-red-500', path: '/debts' },
                                        ].map((item, idx) => (
                                            <button 
                                                key={idx} 
                                                onClick={() => { item.action ? item.action() : navigate(item.path); setIsOpen(false); }}
                                                className="flex items-center justify-end gap-3 w-full"
                                            >
                                                <span className="text-[10px] font-black text-white uppercase tracking-widest bg-black/60 px-2 py-1 rounded-lg backdrop-blur-sm">{item.label}</span>
                                                <div className={cn("p-3 rounded-2xl shadow-xl text-black", item.color)}>
                                                    <item.icon size={20} />
                                                </div>
                                            </button>
                                        ))}
                                    </motion.div>
                                )}
                            </AnimatePresence>

                            <button
                                onClick={() => setIsOpen(!isOpen)}
                                className={cn(
                                    "w-14 h-14 rounded-2xl flex items-center justify-center transition-all shadow-2xl border border-white/10",
                                    isOpen ? "bg-zinc-800 rotate-45" : "bg-primary"
                                )}
                            >
                                <Plus size={28} className={isOpen ? "text-white" : "text-black"} strokeWidth={3} />
                            </button>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
            <ReceiptScannerModal isOpen={isScannerOpen} onClose={() => setIsScannerOpen(false)} />
        </>
    );
}
// src/features/finance/components/QuickExpenseModal.tsx
import { useState, useEffect, useRef } from 'react';
import { Modal } from '@/components/ui/modal';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { playSound, playClick } from '@/lib/sounds';
import { toast } from 'sonner';

export const QuickExpenseModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const [val, setVal] = useState('');
  const [desc, setDesc] = useState('');
  const { addExpense } = useFinanceStore();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  const handleFastSave = () => {
    if (!val || !desc) {
      playSound('error' as any);
      toast.error('Preencha o valor e a descrição');
      return;
    }

    addExpense({ 
      id: Date.now().toString(), 
      name: desc.toUpperCase(), 
      amount: parseFloat(val), 
      date: new Date().toISOString(), 
      category: 'outros',
      isShared: false 
    } as any);

    playSound('success');
    toast.success('Gasto rápido registrado!');
    setVal(''); 
    setDesc(''); 
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={() => { playClick(); onClose(); }} title="⚡ GASTO RÁPIDO">
      <div className="space-y-4 pb-4 pt-2">
        <div className="relative">
          <span className="absolute left-4 top-4 text-xs font-black text-muted-foreground uppercase">R$</span>
          <Input 
            ref={inputRef}
            type="number" 
            placeholder="0.00" 
            value={val} 
            onChange={e => setVal(e.target.value)} 
            className="h-16 pl-10 text-2xl font-black text-red-500 bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-[20px] focus:border-red-500" 
          />
        </div>
        
        <Input 
          placeholder="Ex: COXINHA, CAFÉ, GORJETA" 
          value={desc} 
          onChange={e => setDesc(e.target.value)} 
          className="h-14 font-black uppercase bg-black/5 dark:bg-black/40 border-black/10 dark:border-white/10 rounded-[20px] focus:border-primary" 
        />
        
        <Button onClick={handleFastSave} className="w-full h-16 bg-primary text-black font-black uppercase tracking-[0.2em] shadow-lg rounded-[24px] mt-2 active:scale-95 transition-all text-sm">
          SALVAR AGORA
        </Button>
      </div>
    </Modal>
  );
};
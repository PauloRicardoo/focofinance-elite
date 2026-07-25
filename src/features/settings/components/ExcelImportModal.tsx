// src/components/ExcelImportModal.tsx
// ============================================================================
// VERSÃO MERGADA ELITE V12.0 — SISTEMA COMPLETO DE IMPORTAÇÃO (FULL POWER)
// FOCO: REVISÃO DE ELITE, PARCELAS, DATAS E PREENCHIMENTO AUTOMÁTICO REAL
// ============================================================================

import { useState, useRef, useEffect } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { Button } from '@/components/ui/button';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  FileSpreadsheet, Upload, Loader2, ArrowRight, User, Users, 
  LayoutList, CalendarDays, FileText, Info, Image as ImageIcon, 
  Maximize2, ZoomIn, X, AlertTriangle, Sparkles, CheckCircle2, ChevronRight,
  Eye, HelpCircle, DollarSign, Calendar
} from 'lucide-react';
import { toast } from 'sonner';
import { generateId, cleanExcelText, parseBrazilianNumber } from '@/core/utils/helpers';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

// ✅ Caminhos das Imagens na public/img
const IMG_MATRIX = "/img/modelo-horizontal.png"; 
const IMG_LIST = "/img/modelo-vertical.png";

const MONTH_NAMES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

const DEBT_CATEGORIES_LOCAL = [
  'CASA', 'ALIMENTAÇÃO', 'TRANSPORTE', 'LAZER', 'SAÚDE', 
  'EDUCAÇÃO', 'COMPRAS', 'SERVIÇOS', 'DÍVIDAS', 'OUTROS'
];

const INCOME_CATEGORIES_LOCAL = [
  'SALÁRIO', 'FREELANCE', 'INVESTIMENTO', 'PRESENTE', 'VENDAS', 'OUTROS'
];

export function ExcelImportModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [zoomedImg, setZoomedImg] = useState<string | null>(null);
  const [step, setStep] = useState<'type-select' | 'upload' | 'sheet-select' | 'wizard'>('type-select');
  const [sheetType, setSheetType] = useState<'list' | 'matrix'>('list');
  
  const [workbook, setWorkbook] = useState<any>(null); 
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [importedItems, setImportedItems] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { addDebt, addIncome } = useFinanceStore();

  const [formData, setFormData] = useState({
    type: 'debt' as 'debt' | 'income',
    name: '',
    category: 'OUTROS',
    amount: '',
    totalInst: 1,
    currentInst: 1,
    dateValue: format(new Date(), 'yyyy-MM-dd'),
    dueDay: '10',
    classification: 'pessoal' as 'pessoal' | 'casal',
    isRecurring: false
  });

  // ✅ Sincroniza os dados extraídos do Excel com o formulário do Wizard
  useEffect(() => {
    if (step === 'wizard' && importedItems.length > 0 && importedItems[currentIndex]) {
      const item = importedItems[currentIndex];
      setFormData({
        type: item.isIncome ? 'income' : 'debt',
        name: cleanExcelText(String(item.name || '')).toUpperCase(),
        category: 'OUTROS', 
        amount: typeof item.amount === 'number' ? item.amount.toFixed(2) : '0.00',
        totalInst: item.totalInst || 1,
        currentInst: 1,
        dateValue: format(new Date(), 'yyyy-MM-dd'),
        dueDay: '10',
        classification: 'pessoal',
        isRecurring: (item.totalInst || 1) > 1
      });
    }
  }, [currentIndex, step, importedItems]);

  const resetModal = () => {
    setStep('type-select');
    setImportedItems([]);
    setCurrentIndex(0);
    setIsLoading(false);
    setWorkbook(null);
    setSheetNames([]);
    setZoomedImg(null);
  };

  /* =========================
     LÓGICA DE PROCESSAMENTO
  ========================= */

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsLoading(true);
    try {
      const XLSX = await import('xlsx'); 
      const reader = new FileReader();
      reader.onload = (evt) => {
        try {
          const data = evt.target?.result;
          const wb = XLSX.read(data, { type: 'array' });
          setWorkbook(wb);
          setSheetNames(wb.SheetNames);
          if (wb.SheetNames.length > 1) {
            setStep('sheet-select');
            setIsLoading(false);
          } else {
            processSheet(wb, wb.SheetNames[0], XLSX);
          }
        } catch (err) {
          toast.error('Erro ao ler arquivo.');
          setIsLoading(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } catch (error) {
      setIsLoading(false);
    }
  };

  const processSheet = async (wb: any, sheetName: string, xlsxLib?: any) => {
    setIsLoading(true);
    try {
      const XLSX = xlsxLib || await import('xlsx');
      const ws = wb.Sheets[sheetName];
      const jsonData = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
      if (sheetType === 'matrix') parseMatrixMode(jsonData);
      else parseListMode(jsonData);
    } catch (error) {
      setIsLoading(false);
    }
  };

  const parseMatrixMode = (rows: any[]) => {
    let headerIdx = -1;
    let monthColIndexes: number[] = [];
    for(let i=0; i<Math.min(rows.length, 25); i++) {
      const row = rows[i];
      if(!Array.isArray(row)) continue;
      const foundMonths = row.map((cell, idx) => {
        const txt = String(cell).toLowerCase().trim();
        return MONTH_NAMES.some(m => txt.startsWith(m)) ? idx : -1;
      }).filter(idx => idx !== -1);
      if (foundMonths.length >= 3) { headerIdx = i; monthColIndexes = foundMonths; break; }
    }
    if (headerIdx === -1) { toast.error("Meses não detectados."); setIsLoading(false); return; }
    const items: any[] = [];
    for (let i = headerIdx + 1; i < rows.length; i++) {
      const row = rows[i];
      if (!Array.isArray(row)) continue;
      const rawName = String(row[0] || '').trim();
      if (rawName.length < 2 || ['total', 'saída'].some(k => rawName.toLowerCase().includes(k))) continue;
      let count = 0, firstVal = 0;
      monthColIndexes.forEach(colIdx => {
        const val = parseBrazilianNumber(row[colIdx]);
        if (val > 0) { count++; if (firstVal === 0) firstVal = val; }
      });
      if (firstVal > 0) items.push({ name: rawName, amount: firstVal, totalInst: count || 1, isIncome: false });
    }
    finishParsing(items);
  };

  const parseListMode = (rows: any[]) => {
    const items: any[] = [];
    rows.forEach(row => {
      if (!Array.isArray(row) || row.length < 2) return;
      let name = '', value = 0;
      row.forEach(cell => {
        const valNum = parseBrazilianNumber(cell);
        if (valNum > 0 && value === 0) value = valNum;
        else if (isNaN(valNum) && String(cell).trim().length > 2 && !name) name = String(cell).trim();
      });
      if (name && value > 0) items.push({ name, amount: value, totalInst: 1, isIncome: false });
    });
    finishParsing(items);
  };

  const finishParsing = (items: any[]) => {
    if (items.length === 0) { toast.error('Nenhum dado encontrado.'); setIsLoading(false); return; }
    setImportedItems(items);
    setStep('wizard');
    setIsLoading(false);
  };

  const handleConfirmItem = () => {
    const amount = parseFloat(formData.amount);
    const common = { 
      id: generateId(), 
      name: formData.name, 
      category: formData.category.toLowerCase(), 
      createdAt: new Date().toISOString() 
    };

    if (formData.type === 'debt') {
      const count = formData.totalInst;
      const insts = Array.from({ length: count }, (_, i) => {
        const d = new Date(formData.dateValue + 'T12:00:00');
        d.setMonth(d.getMonth() + i);
        // Ajusta para o dia de vencimento escolhido
        const targetDay = Math.min(parseInt(formData.dueDay), 28);
        d.setDate(targetDay);
        
        return { 
          id: generateId(), 
          number: i + 1, 
          value: amount, 
          dueDate: d.toISOString(), 
          status: 'pending' as any 
        };
      });

      addDebt({ 
        ...common, 
        totalValue: amount * count, 
        installmentsCount: count, 
        installmentValue: amount, 
        startDate: formData.dateValue, 
        recurrence: 'mensal', 
        autoPay: false, 
        isShared: formData.classification === 'casal', 
        installments: insts,
        updatedAt: new Date().toISOString() 
      });
    } else {
      addIncome({ 
        ...common, 
        amount, 
        date: new Date(formData.dateValue + 'T12:00:00').toISOString(), 
        person: formData.classification === 'casal' ? 'user2' : 'user1' 
      });
    }

    if (currentIndex < importedItems.length - 1) setCurrentIndex(prev => prev + 1);
    else { setIsOpen(false); toast.success('Importação Elite concluída!'); }
  };

  /* =========================
     JSX - INTERFACE
  ========================= */

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>
          <Button variant="outline" className="w-full gap-3 h-14 border-zinc-800 bg-zinc-900/50 hover:bg-zinc-900 transition-all shadow-lg group">
            <FileSpreadsheet className="w-5 h-5 text-emerald-500 group-hover:scale-110 transition-transform" />
            <div className="text-left">
              <span className="block text-xs font-black uppercase text-zinc-200 tracking-tight">Importar Planilha</span>
              <span className="block text-[9px] text-muted-foreground font-bold uppercase tracking-widest text-emerald-500/80">Módulo Mestre V12</span>
            </div>
          </Button>
        </DialogTrigger>

        <DialogContent className="max-w-md p-0 bg-zinc-950 border-zinc-800 shadow-2xl overflow-hidden rounded-[40px]">
          <DialogHeader className="p-6 bg-zinc-900/50 border-b border-zinc-800">
            <DialogTitle className="text-xl font-black uppercase text-white tracking-tighter flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-500" />
              {step === 'type-select' ? '1. Iniciar Importação' : step === 'upload' ? '2. Subir Arquivo' : step === 'sheet-select' ? '3. Escolha a Aba' : '4. Revisão Elite'}
            </DialogTitle>
          </DialogHeader>

          <ScrollArea className="max-h-[85vh]">
            {step === 'type-select' && (
              <div className="p-6 space-y-6">
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-3xl flex gap-3 items-start animate-in fade-in duration-500">
                  <AlertTriangle className="text-amber-500 shrink-0 mt-0.5" size={18} />
                  <p className="text-[10px] font-black text-amber-500/90 uppercase leading-relaxed tracking-tighter">
                    Aviso: Para o preenchimento automático de Nome e Valor, sua planilha DEVE seguir um dos modelos abaixo.
                  </p>
                </div>

                <div className="space-y-4">
                  {/* OPÇÃO 1: MATRIZ */}
                  <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-emerald-500/10 rounded-2xl"><CalendarDays className="w-6 h-6 text-emerald-500" /></div>
                        <div><p className="text-sm font-black text-white uppercase tracking-tighter">Matriz Horizontal</p><p className="text-[9px] text-muted-foreground font-bold uppercase">Meses nas colunas</p></div>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => setZoomedImg(IMG_MATRIX)} className="h-10 w-10 bg-white/5 border border-white/5 rounded-xl hover:bg-emerald-500 hover:text-black transition-all">
                        <Eye size={18} />
                      </Button>
                    </div>
                    <Button onClick={() => { setSheetType('matrix'); setStep('upload'); }} className="w-full bg-emerald-500 text-black font-black uppercase rounded-2xl h-12 shadow-lg shadow-emerald-500/10">USAR ESTE MODELO</Button>
                  </div>

                  {/* OPÇÃO 2: LISTA */}
                  <div className="bg-zinc-900/40 border border-zinc-800 rounded-[32px] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-3 bg-blue-500/10 rounded-2xl"><LayoutList className="w-6 h-6 text-blue-500" /></div>
                        <div><p className="text-sm font-black text-white uppercase tracking-tighter">Lista Vertical</p><p className="text-[9px] text-muted-foreground font-bold uppercase">Nome e Valor por linha</p></div>
                      </div>
                      <Button size="icon" variant="ghost" onClick={() => setZoomedImg(IMG_LIST)} className="h-10 w-10 bg-white/5 border border-white/5 rounded-xl hover:bg-blue-500 hover:text-black transition-all">
                        <Eye size={18} />
                      </Button>
                    </div>
                    <Button onClick={() => { setSheetType('list'); setStep('upload'); }} className="w-full bg-blue-600 text-white font-black uppercase rounded-2xl h-12 shadow-lg shadow-blue-500/10">USAR ESTE MODELO</Button>
                  </div>
                </div>
              </div>
            )}

            {step === 'upload' && (
              <div className="p-8 flex flex-col items-center animate-in zoom-in duration-300">
                <div onClick={() => fileInputRef.current?.click()} className="w-full h-56 border-2 border-dashed border-zinc-800 rounded-[44px] flex flex-col items-center justify-center cursor-pointer hover:border-emerald-500/30 transition-all group relative">
                  <div className="absolute inset-0 bg-emerald-500/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-[44px]" />
                  {isLoading ? <Loader2 className="w-12 h-12 animate-spin text-emerald-500" /> : <Upload className="w-12 h-12 text-zinc-700 group-hover:text-emerald-500 group-hover:-translate-y-2 transition-all duration-500" />}
                  <span className="mt-4 text-[10px] font-black uppercase text-muted-foreground tracking-[0.2em]">Importar .xlsx</span>
                  <input type="file" className="hidden" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx,.xls,.xlsm" />
                </div>
                <button onClick={() => setStep('type-select')} className="mt-8 text-[10px] font-black text-zinc-700 underline uppercase tracking-widest hover:text-white transition-colors">Voltar e trocar formato</button>
              </div>
            )}

            {step === 'sheet-select' && (
              <div className="p-6 space-y-3">
                <p className="text-center text-[10px] font-black text-muted-foreground uppercase tracking-widest mb-4">Escolha a aba da planilha</p>
                {sheetNames.map((name) => (
                  <button key={name} onClick={() => { if (workbook) processSheet(workbook, name); }} className="w-full p-5 bg-zinc-900/60 rounded-[28px] border border-zinc-800 flex items-center justify-between hover:bg-zinc-800 transition-all group">
                    <div className="flex items-center gap-4"><FileText className="w-5 h-5 text-zinc-600 group-hover:text-emerald-500" /><span className="text-sm font-black uppercase text-white tracking-tighter">{name}</span></div>
                    <ArrowRight className="w-5 h-5 text-zinc-700" />
                  </button>
                ))}
              </div>
            )}

            {step === 'wizard' && (
              <div className="p-6 space-y-6 animate-in slide-in-from-right duration-500">
                <div className="bg-zinc-900/50 p-1.5 rounded-[20px] border border-white/5 flex gap-2">
                  <button onClick={() => setFormData({...formData, type: 'debt'})} className={cn("flex-1 h-12 rounded-xl text-[10px] font-black uppercase transition-all", formData.type === 'debt' ? "bg-red-600 text-white shadow-xl" : "text-zinc-600 hover:text-zinc-400")}>DÍVIDA</button>
                  <button onClick={() => setFormData({...formData, type: 'income'})} className={cn("flex-1 h-12 rounded-xl text-[10px] font-black uppercase transition-all", formData.type === 'income' ? "bg-emerald-500 text-black shadow-xl" : "text-zinc-600 hover:text-zinc-400")}>RENDA</button>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Nome do Lançamento *</label>
                    <Input value={formData.name} onChange={e => setFormData({...formData, name: e.target.value.toUpperCase()})} className="bg-zinc-900 border-zinc-800 h-14 font-black uppercase rounded-2xl focus:border-emerald-500 transition-colors" />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Categoria</label>
                    <Select value={formData.category} onValueChange={v => setFormData({...formData, category: v})}>
                      <SelectTrigger className="bg-zinc-900 border-zinc-800 h-14 font-black uppercase rounded-2xl"><SelectValue /></SelectTrigger>
                      <SelectContent className="bg-zinc-950 border-zinc-800">
                        {(formData.type === 'debt' ? DEBT_CATEGORIES_LOCAL : INCOME_CATEGORIES_LOCAL).map(cat => (
                          <SelectItem key={cat} value={cat} className="text-xs font-black uppercase">{cat}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Valor (R$)</label>
                      <div className="relative">
                        <DollarSign className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
                        <Input type="number" value={formData.amount} onChange={e => setFormData({...formData, amount: e.target.value})} className="bg-zinc-900 border-zinc-800 h-14 font-black rounded-2xl pl-10 text-white" />
                      </div>
                    </div>
                    {formData.type === 'debt' && (
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Parcelas</label>
                        <Input type="number" value={formData.totalInst} onChange={e => setFormData({...formData, totalInst: parseInt(e.target.value) || 1})} className="bg-zinc-900 border-zinc-800 h-14 font-black text-center rounded-2xl text-white" />
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Data Inicial</label>
                      <div className="relative">
                        <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"/>
                        <Input type="date" value={formData.dateValue} onChange={e => setFormData({...formData, dateValue: e.target.value})} className="bg-zinc-900 border-zinc-800 h-14 font-black rounded-2xl pl-10 text-xs" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase text-zinc-600 ml-2">Dia Venc.</label>
                      <Input type="number" value={formData.dueDay} onChange={e => setFormData({...formData, dueDay: e.target.value})} className="bg-zinc-900 border-zinc-800 h-14 font-black text-center rounded-2xl" />
                    </div>
                  </div>

                  <div className="bg-zinc-900/50 p-1.5 rounded-[20px] border border-zinc-800 flex gap-2">
                    <button onClick={() => setFormData({...formData, classification: 'pessoal'})} className={cn("flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase transition-all", formData.classification === 'pessoal' ? "bg-blue-600 text-white shadow-lg" : "text-zinc-600")}><User size={14}/> Pessoal</button>
                    <button onClick={() => setFormData({...formData, classification: 'casal'})} className={cn("flex-1 h-12 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase transition-all", formData.classification === 'casal' ? "bg-pink-600 text-white shadow-lg" : "text-zinc-600")}><Users size={14}/> Casal</button>
                  </div>

                  <div className="pt-4 space-y-3">
                    <Button onClick={handleConfirmItem} className={cn("w-full h-16 rounded-[28px] font-black uppercase tracking-[0.2em] shadow-2xl active:scale-95 transition-all text-sm", formData.type === 'debt' ? "bg-red-600 text-white" : "bg-emerald-500 text-black")}>
                      Confirmar {currentIndex + 1}/{importedItems.length}
                    </Button>
                    <div className="flex gap-2">
                      <button onClick={() => setCurrentIndex(prev => Math.min(importedItems.length - 1, prev + 1))} className="flex-1 h-10 text-[9px] font-black uppercase text-zinc-600 border border-zinc-800 rounded-xl hover:text-zinc-400 transition-colors">Pular Item</button>
                      <button onClick={resetModal} className="flex-1 h-10 text-[9px] font-black uppercase text-zinc-600 border border-zinc-800 rounded-xl hover:text-zinc-400 transition-colors">Cancelar Tudo</button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </ScrollArea>

          {/* ✅ ZOOM DA IMAGEM CORRIGIDO DENTRO DO DIALOG */}
          {zoomedImg && (
            <div className="absolute inset-0 z-[100] bg-black/98 animate-in fade-in duration-300 flex flex-col items-center justify-center p-6 backdrop-blur-3xl" onClick={() => setZoomedImg(null)}>
              <div className="absolute top-8 right-8 w-12 h-12 bg-white/10 rounded-full flex items-center justify-center border border-white/20 hover:bg-white/20 transition-all"><X size={24} className="text-white" /></div>
              <p className="text-[11px] font-black text-emerald-500 uppercase tracking-[0.4em] mb-8">Modelo de Organização</p>
              <img src={zoomedImg} className="w-full max-h-[65vh] object-contain rounded-[32px] border border-white/10 shadow-2xl" alt="Exemplo" />
              <p className="mt-10 text-[10px] font-black text-muted-foreground uppercase tracking-widest animate-pulse">Toque para fechar</p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
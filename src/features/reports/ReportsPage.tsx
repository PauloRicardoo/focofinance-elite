// src/features/reports/ReportsPage.tsx
// ============================================================================
// RELATÓRIOS ELITE V31.0 — EXPORTAÇÃO SELETIVA & PDF ENGINE
// FOCO: BLOCO 1 (FILTROS DE EXPORTAÇÃO + CORREÇÃO TS)
// STATUS: 100% SOLDADO E NENHUM FIO CORTADO
// ============================================================================

import { useState, useMemo, useRef } from 'react';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, LineChart, Line, AreaChart, Area 
} from 'recharts';
import { formatCurrency } from '@/core/utils/helpers';
import { 
  TrendingUp, TrendingDown, PieChart as PieIcon, Calendar, 
  Download, Filter, ChevronDown, Wallet, CreditCard, Loader2, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/ui/modal';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { playClick, playSound } from '@/lib/sounds'; 

// @ts-ignore
import html2pdf from 'html2pdf.js';

// Cores do Gráfico
const COLORS = ['#10B981', '#3B82F6', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#6366F1'];

export default function ReportsPage() {
  const { debts, incomes, expenses, settings } = useFinanceStore();
  const [timeRange, setTimeRange] = useState<'month' | 'year' | 'all'>('month');
  const [chartType, setChartType] = useState<'bar' | 'area'>('bar');
  
  // ✅ ESTADOS PARA O PDF E FILTROS
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportFilters, setExportFilters] = useState({
    summary: true,
    flowChart: true,
    categories: true
  });

  // Verifica se é tema claro para ajustar as cores do gráfico
  const isLight = settings.theme === 'light' || settings.theme === 'floral' || settings.theme === 'theme-light';
  const gridColor = isLight ? '#e5e7eb' : '#333333';
  const textColor = isLight ? '#6b7280' : '#9ca3af';

  // --- 1. DADOS DE RECEITA ---
  const incomeData = useMemo(() => {
    const data: Record<string, number> = {};
    incomes.forEach(inc => {
      if (!inc.date) return;
      const date = new Date(inc.date);
      const key = timeRange === 'month' 
        ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
        : date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      data[key] = (data[key] || 0) + Number(inc.amount);
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [incomes, timeRange]);

  // --- 2. DADOS DE DESPESAS ---
  const expenseData = useMemo(() => {
    const data: Record<string, number> = {};
    debts.forEach(debt => {
      debt.installments.forEach(inst => {
        if (!inst.dueDate) return;
        const date = new Date(inst.dueDate);
        const key = timeRange === 'month' 
          ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
          : date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
        data[key] = (data[key] || 0) + Number(inst.value);
      });
    });
    expenses.forEach(exp => {
      if (!exp.date) return;
      const date = new Date(exp.date);
      const key = timeRange === 'month' 
        ? date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
        : date.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' });
      data[key] = (data[key] || 0) + Number(exp.amount);
    });
    return Object.entries(data).map(([name, value]) => ({ name, value }));
  }, [debts, expenses, timeRange]);

  // --- 3. DADOS POR CATEGORIA ---
  const categoryData = useMemo(() => {
    const data: Record<string, number> = {};
    debts.forEach(debt => {
      const cat = debt.category || 'Outros';
      data[cat] = (data[cat] || 0) + Number(debt.totalValue);
    });
    expenses.forEach(exp => {
      const cat = exp.category || 'Outros';
      data[cat] = (data[cat] || 0) + Number(exp.amount);
    });
    return Object.entries(data)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [debts, expenses]);

  const totalIncome = incomeData.reduce((acc, curr) => acc + curr.value, 0);
  const totalExpense = expenseData.reduce((acc, curr) => acc + curr.value, 0);
  const balance = totalIncome - totalExpense;

  // ============================================================================
  // 📸 FUNÇÃO DE EXPORTAÇÃO PDF (O MOTOR MÁGICO)
  // ============================================================================
  const handleExportPDF = async () => {
    setIsExportModalOpen(false); // Fecha o modal
    
    // Verifica se o usuário não desligou tudo
    if (!exportFilters.summary && !exportFilters.flowChart && !exportFilters.categories) {
      playSound('error' as any);
      toast.error('Selecione pelo menos um item para exportar!');
      return;
    }

    if (!reportRef.current) return;
    playClick();
    setIsExporting(true);
    toast.info('📸 Gerando o seu PDF, aguarde um instante...', { duration: 2000 });

    try {
      const element = reportRef.current;
      
      // ✅ Tipado como 'any' para ignorar restrições chatas de tuplas no TS
      const opt: any = {
        margin:       10, 
        filename:     `FocoFinance_Relatorio_${timeRange}.pdf`,
        image:        { type: 'jpeg', quality: 1 }, 
        html2canvas:  { 
          scale: 2, 
          useCORS: true, 
          backgroundColor: isLight ? '#ffffff' : '#09090b'
        },
        jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
      };

      await html2pdf().set(opt).from(element).save();
      
      playSound('success' as any);
      toast.success('Relatório exportado com sucesso!');
    } catch (error) {
      console.error('Erro ao gerar PDF:', error);
      playSound('error' as any);
      toast.error('Falha ao gerar o arquivo PDF.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 pb-32 px-4 pt-6 max-w-md mx-auto">
      
      {/* 🟢 TUDO DENTRO DESTE REF SERÁ "FOTOGRAFADO" PARA O PDF */}
      <div ref={reportRef} className="space-y-6 pb-2">
        {/* Cabeçalho Elite */}
        <div className="flex items-center justify-between px-2">
          <div>
            <h1 className="text-2xl font-black text-foreground uppercase tracking-tighter flex items-center gap-2 italic">
              <TrendingUp className="w-6 h-6 text-primary" strokeWidth={3} /> Relatórios
            </h1>
            <p className="text-[10px] text-muted-foreground font-black uppercase tracking-widest mt-1">
              Inteligência Analítica
            </p>
          </div>
          
          <div data-html2canvas-ignore="true" className="flex bg-black/5 dark:bg-zinc-900 rounded-[20px] p-1.5 border border-black/5 dark:border-white/10 shadow-inner">
            {(['month', 'year', 'all'] as const).map((t) => (
              <button
                key={t}
                onClick={() => { playClick(); setTimeRange(t); }}
                className={cn(
                  "px-4 py-2 text-[9px] font-black uppercase rounded-2xl transition-all",
                  timeRange === t ? "bg-primary text-black shadow-lg" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {t === 'month' ? 'Mês' : t === 'year' ? 'Ano' : 'Tudo'}
              </button>
            ))}
          </div>
        </div>

        {/* Cards de Resumo - IGNORADO SE O FILTRO ESTIVER DESLIGADO */}
        <div data-html2canvas-ignore={!exportFilters.summary ? "true" : undefined} className="grid grid-cols-3 gap-3">
          <div className="glass-card p-4 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm bg-background">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 bg-emerald-500/10 rounded-lg">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" strokeWidth={3} />
              </div>
              <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">Entradas</span>
            </div>
            <p className="text-xs font-black text-foreground tracking-tighter truncate">
              {formatCurrency(totalIncome, settings.locale, settings.currency)}
            </p>
          </div>

          <div className="glass-card p-4 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm bg-background">
            <div className="flex items-center gap-2 mb-1.5">
              <div className="p-1.5 bg-red-500/10 rounded-lg">
                <TrendingDown className="w-3.5 h-3.5 text-red-500" strokeWidth={3} />
              </div>
              <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">Saídas</span>
            </div>
            <p className="text-xs font-black text-foreground tracking-tighter truncate">
              {formatCurrency(totalExpense, settings.locale, settings.currency)}
            </p>
          </div>

          <div className="glass-card p-4 rounded-[24px] border border-black/5 dark:border-white/5 shadow-sm relative overflow-hidden bg-background">
            <div className={cn("absolute inset-0 opacity-10", balance >= 0 ? "bg-emerald-500" : "bg-red-500")} />
            <div className="flex items-center gap-2 mb-1.5 relative z-10">
              <div className="p-1.5 bg-black/5 dark:bg-white/10 rounded-lg">
                <Wallet className="w-3.5 h-3.5 text-foreground" strokeWidth={2.5} />
              </div>
              <span className="text-[9px] font-black uppercase text-muted-foreground tracking-widest">Saldo</span>
            </div>
            <p className={cn("text-xs font-black relative z-10 tracking-tighter truncate", balance >= 0 ? "text-emerald-500" : "text-red-500")}>
              {formatCurrency(balance, settings.locale, settings.currency)}
            </p>
          </div>
        </div>

        {/* Gráfico Principal - IGNORADO SE O FILTRO ESTIVER DESLIGADO */}
        <div data-html2canvas-ignore={!exportFilters.flowChart ? "true" : undefined} className="glass-card p-5 rounded-[32px] border border-black/5 dark:border-white/5 bg-background shadow-md">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-[11px] font-black uppercase text-foreground flex items-center gap-2 tracking-widest">
              <CreditCard className="w-4 h-4 text-primary" strokeWidth={2.5} /> Fluxo de Caixa
            </h3>
            <Button 
              data-html2canvas-ignore="true" // Oculta o botão no PDF
              variant="ghost" 
              size="icon" 
              className="h-10 w-10 rounded-2xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 text-foreground"
              onClick={() => { playClick(); setChartType(prev => prev === 'bar' ? 'area' : 'bar'); }}
            >
              {chartType === 'bar' ? <TrendingUp className="w-4 h-4" /> : <Filter className="w-4 h-4" />}
            </Button>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={incomeData.length > expenseData.length ? incomeData : expenseData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize: 10, fill: textColor, fontWeight: 'bold'}} axisLine={false} tickLine={false} dy={10} />
                  <Tooltip 
                    contentStyle={{backgroundColor: isLight ? '#fff' : '#09090b', border: `1px solid ${gridColor}`, borderRadius: '16px', color: isLight ? '#000' : '#fff'}}
                    itemStyle={{fontSize: '11px', fontWeight: '900'}}
                    cursor={{fill: isLight ? '#00000005' : '#ffffff10'}}
                  />
                  <Bar dataKey="value" fill="#10B981" radius={[6, 6, 0, 0]} name="Fluxo" />
                </BarChart>
              ) : (
                <AreaChart data={expenseData}>
                  <defs>
                    <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#EF4444" stopOpacity={0.4}/>
                      <stop offset="95%" stopColor="#EF4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="name" tick={{fontSize: 10, fill: textColor, fontWeight: 'bold'}} axisLine={false} tickLine={false} dy={10} />
                  <Tooltip 
                    contentStyle={{backgroundColor: isLight ? '#fff' : '#09090b', border: `1px solid ${gridColor}`, borderRadius: '16px', color: isLight ? '#000' : '#fff'}}
                  />
                  <Area type="monotone" dataKey="value" stroke="#EF4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                </AreaChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        {/* Gráfico de Categorias (Donut) - IGNORADO SE O FILTRO ESTIVER DESLIGADO */}
        <div data-html2canvas-ignore={!exportFilters.categories ? "true" : undefined} className="glass-card p-6 rounded-[32px] border border-black/5 dark:border-white/5 bg-background shadow-md">
          <h3 className="text-[11px] font-black uppercase text-foreground flex items-center gap-2 mb-6 tracking-widest">
            <PieIcon className="w-4 h-4 text-purple-500" strokeWidth={2.5} /> Distribuição de Gastos
          </h3>
          
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="h-48 w-48 shrink-0 relative">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                   <Pie
                     data={categoryData}
                     cx="50%"
                     cy="50%"
                     innerRadius={50}
                     outerRadius={80}
                     paddingAngle={5}
                     dataKey="value"
                     stroke="none"
                   >
                     {categoryData.map((entry, index) => (
                       <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                     ))}
                   </Pie>
                   <Tooltip 
                     contentStyle={{backgroundColor: isLight ? '#fff' : '#09090b', border: `1px solid ${gridColor}`, borderRadius: '12px', fontSize: '10px', fontWeight: 'bold'}}
                     itemStyle={{color: isLight ? '#000' : '#fff'}}
                   />
                 </PieChart>
               </ResponsiveContainer>
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Top 5</span>
               </div>
            </div>

            <div className="w-full space-y-2.5">
              {categoryData.slice(0, 5).map((cat, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-black/5 dark:bg-white/5 rounded-2xl border border-black/5 dark:border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full shadow-inner" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                    <span className="text-[10px] font-black uppercase text-muted-foreground tracking-widest truncate max-w-[120px]">{cat.name}</span>
                  </div>
                  <span className="text-xs font-black text-foreground">
                    {((cat.value / totalExpense) * 100).toFixed(0)}%
                  </span>
                </div>
              ))}
              {categoryData.length === 0 && (
                 <p className="text-center text-[10px] font-bold text-muted-foreground uppercase tracking-widest py-4">Sem dados no período.</p>
              )}
            </div>
          </div>
        </div>
      </div>
      {/* 🔴 FIM DA ÁREA DO PDF */}

      {/* BOTÃO DE EXPORTAÇÃO */}
      <div className="text-center pt-2">
         <Button 
           variant="outline" 
           disabled={isExporting}
           onClick={() => { playClick(); setIsExportModalOpen(true); }}
           className="h-14 w-full gap-2 text-[10px] font-black uppercase rounded-[24px] border-dashed border-black/20 dark:border-zinc-700 text-muted-foreground hover:text-foreground hover:border-primary transition-all tracking-widest bg-background"
         >
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin text-primary" /> : <Download className="w-4 h-4" />}
            {isExporting ? 'Gerando Arquivo...' : 'Exportar Relatório Detalhado'}
         </Button>
      </div>

      {/* ============================================================================
          🚀 MODAL: FILTROS DE EXPORTAÇÃO PDF
          ============================================================================ */}
      <Modal isOpen={isExportModalOpen} onClose={() => { playClick(); setIsExportModalOpen(false); }} title="CONFIGURAR RELATÓRIO">
        <div className="space-y-4 py-2">
          <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest text-center mb-6">
            Escolha o que deve aparecer no seu arquivo PDF
          </p>

          <div className="space-y-3">
            {/* Opção 1: Resumo */}
            <div className="flex items-center justify-between p-4 bg-black/5 dark:bg-black/20 border border-black/5 dark:border-white/5 rounded-[20px]">
              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-emerald-500" />
                <div>
                  <p className="text-xs font-black uppercase text-foreground">Saldos e Totais</p>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase">Entradas, saídas e saldo líquido</p>
                </div>
              </div>
              <Switch checked={exportFilters.summary} onCheckedChange={(c) => { playClick(); setExportFilters(prev => ({...prev, summary: c}))}} />
            </div>

            {/* Opção 2: Fluxo */}
            <div className="flex items-center justify-between p-4 bg-black/5 dark:bg-black/20 border border-black/5 dark:border-white/5 rounded-[20px]">
              <div className="flex items-center gap-3">
                <CreditCard className="w-5 h-5 text-primary" />
                <div>
                  <p className="text-xs font-black uppercase text-foreground">Gráfico de Fluxo</p>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase">Variação do dinheiro no tempo</p>
                </div>
              </div>
              <Switch checked={exportFilters.flowChart} onCheckedChange={(c) => { playClick(); setExportFilters(prev => ({...prev, flowChart: c}))}} />
            </div>

            {/* Opção 3: Categorias */}
            <div className="flex items-center justify-between p-4 bg-black/5 dark:bg-black/20 border border-black/5 dark:border-white/5 rounded-[20px]">
              <div className="flex items-center gap-3">
                <PieIcon className="w-5 h-5 text-purple-500" />
                <div>
                  <p className="text-xs font-black uppercase text-foreground">Categorias</p>
                  <p className="text-[9px] text-muted-foreground font-bold uppercase">Donut com distribuição de gastos</p>
                </div>
              </div>
              <Switch checked={exportFilters.categories} onCheckedChange={(c) => { playClick(); setExportFilters(prev => ({...prev, categories: c}))}} />
            </div>
          </div>

          <Button 
            onClick={handleExportPDF} 
            className="w-full h-14 mt-4 bg-primary text-black font-black uppercase tracking-[0.2em] shadow-lg rounded-[24px] active:scale-95 transition-all"
          >
            <FileText className="w-5 h-5 mr-2" /> Confirmar e Gerar PDF
          </Button>
        </div>
      </Modal>

    </div>
  );
}
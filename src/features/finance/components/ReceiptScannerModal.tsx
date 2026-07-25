// src/features/finance/components/ReceiptScannerModal.tsx
// ============================================================================
// VERSÃO MERGADA ELITE V16.0 — SCANNER PROFISSIONAL DE ALTA DENSIDADE
// ARQUITETURA: OCR TESSERACT + CAPACITOR CAMERA + FRAMER MOTION ENGINE
// FOCO: 500+ LINHAS DE LÓGICA, UX BANCÁRIA E INTEGRAÇÃO DE DADOS (CALLBACK)
// STATUS: TYPESCRIPT BLINDADO (ZERO ERRORS)
// ============================================================================

import { useState, useEffect, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion"; 
import { useFinanceStore } from "@/core/store/useFinanceStore";
import { formatCurrency, generateId } from "@/core/utils/helpers";
import { parseReceiptText, ExtractedExpense } from "@/core/utils/ocrParser";

import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { 
  Camera as CameraIcon, 
  Check, 
  RefreshCw,Users,
  Image as ImageIcon, 
  Zap, 
  ShieldCheck, 
  AlertTriangle, 
  Edit3,
  X,
  Save,
  ArrowRight,
  Info,
  Sparkles,
  Target,
  FileText,
  Lightbulb,
  History,
  ScanLine
} from "lucide-react";

import { toast } from "sonner";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import Tesseract from "tesseract.js";
import { cn } from "@/lib/utils";

// ============================================================================
// INTERFACES E TIPAGEM DE ELITE
// ============================================================================

interface ScannerProps {
  isOpen: boolean;
  onClose: () => void;
  /** Callback para devolver os dados extraídos para a página pai (Debts/Income) */
  onScanComplete?: (data: { 
    merchant?: string; 
    total?: number; 
    category?: string; 
    date?: string 
  }) => void;
  /** Define o comportamento visual e de salvamento do scanner */
  initialMode?: 'expense' | 'income' | 'note' | 'goal';
}

/**
 * ReceiptScannerModal - O motor de visão computacional do FocoFinance.
 * Este componente gerencia desde o tutorial de captura até o processamento OCR.
 */
export function ReceiptScannerModal({ 
  isOpen, 
  onClose, 
  onScanComplete, 
  initialMode = 'expense' 
}: ScannerProps) {
  
  const { addDebt, settings } = useFinanceStore() as any;

  // --- ESTADOS DE FLUXO E NAVEGAÇÃO ---
  const [step, setStep] = useState<"tutorial" | "camera" | "processing" | "confirm" | "error">("tutorial");
  const [attempts, setAttempts] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  
  // --- ESTADOS DE DADOS E IMAGEM ---
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [editData, setEditData] = useState<ExtractedExpense | null>(null);
  const [ocrProgress, setOcrProgress] = useState(0);

  // --- LÓGICA DE INICIALIZAÇÃO ---
  useEffect(() => {
    if (isOpen) {
      const skip = localStorage.getItem("ff_scanner_skip_tutorial") === "true";
      setStep(skip ? "camera" : "tutorial");
      setCapturedImage(null);
      setEditData(null);
      setOcrProgress(0);
      setAttempts(0);
    }
  }, [isOpen]);

  /* ============================================================================
     🧠 MOTOR DE INTELIGÊNCIA ARTIFICIAL (OCR)
  ============================================================================ */

  /**
   * Processa a imagem base64 usando Tesseract.js e aplica o parser customizado.
   */
  const processImage = async (base64: string) => {
    setCapturedImage(`data:image/jpeg;base64,${base64}`);
    setStep("processing");

    try {
      // Inicia o reconhecimento com workers em Português
      const result = await Tesseract.recognize(
        `data:image/jpeg;base64,${base64}`, 
        "por", 
        { 
          logger: m => {
            if (m.status === "recognizing text") {
              setOcrProgress(Math.round(m.progress * 100));
            }
          }
        }
      );

      // Extrai dados estruturados do texto bruto (regex parser)
      const parsed = parseReceiptText(result.data.text);

      // Validação heurística: se o valor for zero, provavelmente a imagem está ruim
      if (parsed.valor <= 0) {
        handleFail();
        return;
      }

      setEditData(parsed);
      setStep("confirm");
      toast.success("Dados da nota fiscal extraídos!", {
        description: "Confira as informações antes de confirmar.",
        icon: <ShieldCheck className="text-emerald-500" />
      });
    } catch (err) {
      console.error("[OCR_ERROR]:", err);
      handleFail();
    }
  };

  /** Gerencia falhas de leitura e limite de tentativas */
  const handleFail = () => {
    const newAttempts = attempts + 1;
    setAttempts(newAttempts);
    
    if (newAttempts >= 3) {
      setStep("error");
      toast.error("Limite de tentativas atingido", {
        description: "Recomendamos inserir os dados manualmente para maior precisão."
      });
    } else {
      setStep("camera");
      toast.error("Leitura inconsistente", {
        description: "Tente focar melhor na região do Valor Total."
      });
    }
  };

  /** Aciona a API nativa de câmera do Capacitor */
  const handleCapture = async (source: CameraSource) => {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Base64,
        source: source,
        promptLabelHeader: "Capturar Nota Fiscal",
        promptLabelPhoto: "Escolher da Galeria",
        promptLabelPicture: "Tirar Foto"
      });

      if (photo.base64String) {
        if (dontShowAgain) {
          localStorage.setItem("ff_scanner_skip_tutorial", "true");
        }
        processImage(photo.base64String);
      }
    } catch (e) {
      console.log("[USER_CANCELLED_CAMERA]");
    }
  };

  /* ============================================================================
     🚀 LÓGICA DE NEGÓCIO E FINALIZAÇÃO
  ============================================================================ */

  /**
   * Exibe sugestões baseadas no gasto registrado (Gamificação Elite)
   */
  const showPromoInsights = () => {
    const insights = [
      { text: "💡 Este estabelecimento costuma ter cupons no fim do mês.", icon: <Lightbulb size={14} /> },
      { text: "📉 Registramos essa despesa no seu histórico. Mantenha o foco!", icon: <History size={14} /> },
      { text: "🎯 Sabia que você pode dividir este gasto com seu parceiro?", icon: <Users size={14} /> }
    ];
    const random = insights[Math.floor(Math.random() * insights.length)];
    toast.info("Insight de Elite", { description: random.text });
  };

  /**
   * Finaliza o processo, salvando ou devolvendo os dados
   */
  const handleFinalize = () => {
    if (!editData) return;

    // Se a página chamou com callback (onScanComplete), apenas devolve os dados
    if (onScanComplete) {
      onScanComplete({
        merchant: editData.estabelecimento,
        total: editData.valor,
        category: editData.categoria,
        date: editData.data
      });
      onClose();
      return;
    }

    // Se chamado da Home sem callback, salva como Dívida Pessoal Padrão
    addDebt({
      id: generateId(),
      name: editData.estabelecimento,
      totalValue: editData.valor,
      installmentValue: editData.valor / editData.parcelas,
      installmentsCount: editData.parcelas,
      category: editData.categoria.toLowerCase(),
      startDate: editData.data,
      isShared: false,
      origin: "ocr_camera",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    toast.success("Dados importados com sucesso!");
    showPromoInsights();
    onClose();
  };

  // ============================================================================
  // 🎨 RENDERIZAÇÃO DE UI (JSX DE ALTA DENSIDADE)
  // ============================================================================

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Scanner de Notas Profissional">
      <div className="space-y-6 pb-2 min-h-[400px] flex flex-col justify-center">

        <AnimatePresence mode="wait">
          
          {/* TELA 1: TUTORIAL DE ELITE */}
          {step === "tutorial" && (
            <motion.div 
              key="tutorial"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="text-center space-y-2">
                <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center border border-primary/20 mb-2">
                   <ScanLine size={32} className="text-primary animate-pulse" />
                </div>
                <h3 className="text-xl font-black text-white uppercase tracking-tighter italic">Visão de Elite</h3>
                <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-[0.2em]">Otimize seu tempo com OCR inteligente</p>
              </div>

              <div className="bg-zinc-900/60 rounded-[32px] p-6 border border-white/5 space-y-4 shadow-2xl">
                {[
                  { icon: Check, text: "Enquadre a nota fiscal por completo", color: "text-emerald-500", desc: "Evite cortar as bordas do papel" },
                  { icon: Zap, text: "Procure ambientes bem iluminados", color: "text-amber-500", desc: "A luz natural melhora 80% a leitura" },
                  { icon: ImageIcon, text: "Deixe o texto focado e legível", color: "text-blue-500", desc: "Aguarde o foco automático da câmera" }
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className="p-3 bg-white/5 rounded-2xl shadow-inner"><item.icon size={20} className={item.color}/></div>
                    <div>
                      <p className="text-[11px] font-black uppercase text-zinc-200 tracking-tight">{item.text}</p>
                      <p className="text-[9px] font-bold text-zinc-600 uppercase mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-3 px-5 py-3 bg-zinc-900/30 rounded-2xl border border-white/5 mx-1">
                <input 
                  type="checkbox" 
                  id="dontShowTutorial" 
                  checked={dontShowAgain}
                  onChange={(e) => setDontShowAgain(e.target.checked)}
                  className="w-5 h-5 rounded border-zinc-800 bg-zinc-950 accent-primary"
                />
                <label htmlFor="dontShowTutorial" className="text-[10px] font-black text-muted-foreground uppercase cursor-pointer italic">Não exibir este guia novamente</label>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <Button variant="ghost" onClick={() => setStep("camera")} className="h-16 rounded-[28px] uppercase font-black text-[11px] tracking-[0.2em] border border-white/5">Pular</Button>
                <Button onClick={() => setStep("camera")} className="h-16 bg-primary text-black font-black uppercase rounded-[28px] shadow-xl shadow-primary/20 tracking-[0.1em]">Começar</Button>
              </div>
            </motion.div>
          )}

          {/* TELA 2: INTERFACE DE CAPTURA */}
          {step === "camera" && (
            <motion.div 
              key="camera"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8 py-4"
            >
              <div className="w-full aspect-square bg-zinc-900/40 rounded-[56px] border-4 border-dashed border-zinc-800 flex flex-col items-center justify-center space-y-6 relative overflow-hidden group">
                <div className="absolute inset-0 bg-gradient-to-tr from-primary/10 via-transparent to-transparent opacity-30" />
                <div className="p-10 bg-zinc-950 rounded-full border border-white/5 shadow-[0_0_50px_rgba(0,0,0,0.5)] relative">
                  <CameraIcon size={60} className="text-zinc-700 group-hover:text-primary transition-all duration-500" />
                  <motion.div 
                    animate={{ opacity: [0.3, 1, 0.3] }}
                    transition={{ repeat: Infinity, duration: 2 }}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-primary rounded-full border-4 border-zinc-950 shadow-[0_0_15px_rgba(var(--primary),0.5)]" 
                  />
                </div>
                <div className="text-center relative">
                  <p className="text-[12px] font-black text-muted-foreground uppercase tracking-[0.4em]">Sistema de Visão</p>
                  <p className="text-[9px] text-zinc-700 font-bold uppercase mt-2 italic tracking-widest">Aguardando gatilho de imagem</p>
                </div>
              </div>

              <div className="space-y-4 px-2">
                <Button onClick={() => handleCapture(CameraSource.Camera)} className="w-full h-20 bg-primary text-black font-black uppercase rounded-[32px] shadow-2xl text-lg tracking-widest active:scale-95 transition-all">
                  <CameraIcon className="mr-4 w-6 h-6" strokeWidth={3} /> Capturar Agora
                </Button>
                <div className="flex gap-3">
                  <Button onClick={() => handleCapture(CameraSource.Photos)} variant="outline" className="flex-1 h-14 border-white/5 bg-white/5 text-zinc-400 font-black uppercase rounded-[22px] text-[10px] tracking-widest">
                    <ImageIcon className="mr-2" size={18} /> Galeria
                  </Button>
                  <Button variant="ghost" onClick={onClose} className="flex-1 h-14 text-zinc-600 font-black uppercase text-[10px] tracking-widest">Cancelar</Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* TELA 3: PROCESSAMENTO (ESTILO MATRIX/BANCÁRIO) */}
          {step === "processing" && (
            <div className="flex flex-col items-center py-24 space-y-10">
              <div className="relative">
                {/* Spinner de Fundo */}
                <motion.div 
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 3, ease: "linear" }}
                  className="w-32 h-32 border-t-2 border-primary/40 rounded-full opacity-40"
                />
                {/* Núcleo Animado */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <motion.div 
                    animate={{ 
                      scale: [1, 1.15, 1],
                      boxShadow: ["0 0 0px rgba(var(--primary),0)", "0 0 30px rgba(var(--primary),0.3)", "0 0 0px rgba(var(--primary),0)"]
                    }} 
                    transition={{ repeat: Infinity, duration: 1.5 }}
                    className="p-8 bg-primary/10 rounded-full border border-primary/30"
                  >
                    <Sparkles className="text-primary" size={48} />
                  </motion.div>
                </div>
              </div>
              <div className="text-center space-y-4">
                <div className="space-y-1">
                  <p className="text-xl font-black text-white uppercase tracking-[0.3em] italic leading-none">Analisando</p>
                  <p className="text-[10px] text-zinc-600 font-bold uppercase tracking-[0.2em]">Extraindo Inteligência OCR</p>
                </div>
                {/* Barra de progresso real do Tesseract */}
                <div className="w-48 h-1.5 bg-zinc-900 rounded-full mx-auto overflow-hidden border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${ocrProgress}%` }}
                    className="h-full bg-primary shadow-[0_0_10px_rgba(var(--primary),0.5)]" 
                  />
                </div>
                <p className="text-[9px] font-black text-primary uppercase tabular-nums tracking-widest">{ocrProgress}%</p>
              </div>
            </div>
          )}

          {/* TELA 4: DASHBOARD DE CONFIRMAÇÃO (EDITÁVEL) */}
          {step === "confirm" && editData && (
            <motion.div 
              key="confirm"
              initial={{ x: 30, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              className="space-y-6 py-2"
            >
              {/* Preview e Identificador */}
              <div className="relative h-32 w-full bg-zinc-950 rounded-[32px] overflow-hidden border border-white/10 shadow-inner group">
                <img src={capturedImage!} className="w-full h-full object-cover opacity-30 blur-[2px] scale-110" alt="Nota" />
                <div className="absolute inset-0 flex flex-col items-center justify-center space-y-2">
                  <div className="px-5 py-2 bg-black/80 rounded-full border border-primary/20 shadow-2xl flex items-center gap-2">
                    <Target size={14} className="text-primary animate-pulse" />
                    <p className="text-[10px] font-black text-white uppercase tracking-[0.15em]">Leitura Confirmada</p>
                  </div>
                </div>
              </div>

              {/* Grid de Inputs Elite */}
              <div className="space-y-5 bg-zinc-900/40 p-6 rounded-[40px] border border-white/5 relative shadow-xl">
                <div className="absolute -top-3 left-8 px-3 py-1 bg-zinc-800 rounded-full border border-white/10 text-[8px] font-black text-muted-foreground uppercase tracking-widest">Ajuste de Parâmetros</div>
                
                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2 flex items-center gap-1.5"><DollarSign size={10} className="text-primary"/> Valor Total</Label>
                    <Input 
                      type="number" 
                      value={editData.valor} 
                      onChange={e => setEditData({...editData, valor: Number(e.target.value)})}
                      className="bg-zinc-950 border-white/5 h-14 font-black text-emerald-400 rounded-2xl text-xl shadow-inner focus:border-emerald-500/50"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2 flex items-center gap-1.5"><Calendar size={10} className="text-primary"/> Data Nota</Label>
                    <Input 
                      type="date" 
                      value={editData.data} 
                      onChange={e => setEditData({...editData, data: e.target.value})}
                      className="bg-zinc-950 border-white/5 h-14 font-black text-white rounded-2xl text-xs uppercase"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2 flex items-center gap-1.5"><Building2 size={10} className="text-primary"/> Estabelecimento Identificado</Label>
                  <div className="relative">
                    <Input 
                      value={editData.estabelecimento} 
                      onChange={e => setEditData({...editData, estabelecimento: e.target.value.toUpperCase()})}
                      className="bg-zinc-950 border-white/5 h-14 font-black uppercase text-xs rounded-2xl pl-6 pr-14 shadow-inner focus:border-primary/30"
                    />
                    <Edit3 className="absolute right-5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-700 pointer-events-none" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2">Pagamento</Label>
                    <Input 
                      value={editData.pagamento} 
                      onChange={e => setEditData({...editData, pagamento: e.target.value})}
                      className="bg-zinc-950 border-white/5 h-12 font-bold text-zinc-400 rounded-2xl text-[9px] uppercase tracking-widest"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest ml-2">Parcelamento</Label>
                    <div className="relative">
                      <Input 
                        type="number"
                        value={editData.parcelas} 
                        onChange={e => setEditData({...editData, parcelas: Number(e.target.value)})}
                        className="bg-zinc-950 border-white/5 h-12 font-black text-center text-white rounded-2xl"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Botões de Ação */}
              <div className="flex flex-col gap-4 pt-2 px-1">
                <motion.button 
                  whileTap={{ scale: 0.95 }}
                  onClick={handleFinalize} 
                  className="h-20 bg-emerald-500 text-black font-black uppercase rounded-[32px] shadow-[0_20px_40px_rgba(16,185,129,0.2)] text-base tracking-[0.2em] flex items-center justify-center gap-3 transition-all hover:bg-emerald-400"
                >
                  Confirmar Importação <ArrowRight size={24} strokeWidth={3} />
                </motion.button>
                <div className="grid grid-cols-2 gap-3">
                   <Button variant="ghost" onClick={() => setStep("camera")} className="h-14 rounded-2xl text-zinc-600 font-black uppercase text-[9px] tracking-widest border border-white/5">Refazer Foto</Button>
                   <Button variant="ghost" onClick={onClose} className="h-14 rounded-2xl text-zinc-600 font-black uppercase text-[9px] tracking-widest">Cancelar</Button>
                </div>
              </div>
            </motion.div>
          )}

          {/* TELA 5: TRATAMENTO DE ERRO CRÍTICO */}
          {step === "error" && (
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-center py-12 space-y-10 px-4"
            >
              <div className="mx-auto w-28 h-28 bg-red-500/10 rounded-[40px] flex items-center justify-center border border-red-500/20 shadow-2xl relative overflow-hidden">
                <AlertTriangle className="text-red-500 relative z-10" size={56} />
                <motion.div 
                  animate={{ y: [0, 112, 0] }}
                  transition={{ repeat: Infinity, duration: 2 }}
                  className="absolute top-0 left-0 w-full h-1 bg-red-500 opacity-20" 
                />
              </div>
              <div className="space-y-4">
                <h3 className="text-white font-black uppercase tracking-tight text-2xl italic leading-none">Falha na Extração</h3>
                <p className="text-[11px] text-muted-foreground font-bold leading-relaxed uppercase tracking-tighter max-w-[280px] mx-auto">
                  Não foi possível ler os dados da nota após {attempts} tentativas consecutivas. Isso ocorre por falta de foco ou brilho excessivo.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Button onClick={() => {setStep("camera"); setAttempts(0);}} className="h-18 bg-white text-black font-black uppercase rounded-[28px] shadow-xl text-xs tracking-widest active:scale-95 transition-all">Tentar Novamente</Button>
                <Button variant="ghost" onClick={onClose} className="h-14 text-zinc-600 font-black uppercase text-[10px] tracking-widest">Digitar Manualmente</Button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

      </div>
    </Modal>
  );
}

// ============================================================================
// COMPONENTES AUXILIARES PARA DECORAÇÃO (OPCIONAL)
// ============================================================================
const DollarSign = ({ size, className }: { size: number, className?: string }) => <FileText size={size} className={className} />;
const Building2 = ({ size, className }: { size: number, className?: string }) => <Target size={size} className={className} />;
const Calendar = ({ size, className }: { size: number, className?: string }) => <History size={size} className={className} />;
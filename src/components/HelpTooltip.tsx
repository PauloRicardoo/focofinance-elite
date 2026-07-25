// FocoFinance - Help Tooltip Component
// Tooltips explicativos para termos técnicos

import { HelpCircle } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'; 
import { cn } from '@/lib/utils';

// Glossário de termos financeiros
const FINANCIAL_TERMS: Record<string, string> = {
  parcela: 'Cada pagamento mensal de uma dívida parcelada. Ex: Se você comprou algo em 12x, cada "x" é uma parcela.',
  recorrente: 'Algo que se repete todo mês automaticamente, como salário ou assinatura de streaming.',
  vencimento: 'O dia limite para pagar sem multa ou juros.',
  diaDoSalario: 'O dia do mês que você recebe seu salário. Usado para calcular se você ficará negativo antes de receber.',
  juros: 'Valor extra cobrado quando você atrasa um pagamento ou parcela uma compra.',
  financiamento: 'Empréstimo para comprar algo específico (casa, carro, moto) pago em parcelas fixas.',
  emprestimo: 'Dinheiro que você pega emprestado e precisa devolver com juros.',
  saldo: 'Quanto sobra (positivo) ou falta (negativo) depois de somar rendas e subtrair gastos.',
  proporcional: 'Divisão baseada na renda de cada um. Quem ganha mais, paga mais.',
  acerto: 'Quando alguém paga o que deve para o outro, zerando a conta.',
  reservaEmergencia: 'Dinheiro guardado para imprevistos. Ideal: 6 meses de gastos.',
  xp: 'Pontos de experiência que você ganha ao usar o app. Acumule XP para subir de nível!',
  nivel: 'Seu progresso no app. Quanto mais XP, maior o nível e mais recompensas!',
  conquista: 'Medalhas que você desbloqueia ao completar objetivos financeiros.',
  dividaCompartilhada: 'Dívida que você divide com seu parceiro(a) no modo casal.',
};

interface HelpTooltipProps {
  term: keyof typeof FINANCIAL_TERMS;
  className?: string;
  iconSize?: 'sm' | 'md' | 'lg';
}

const iconSizes = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-5 h-5',
};

export function HelpTooltip({ term, className, iconSize = 'sm' }: HelpTooltipProps) {
  const explanation = FINANCIAL_TERMS[term];
  
  if (!explanation) {
    console.warn(`HelpTooltip: termo "${term}" não encontrado no glossário`);
    return null;
  }

  return (
    <Tooltip delayDuration={100}>
      <TooltipTrigger asChild>
        <button 
          type="button"
          className={cn(
            'inline-flex items-center justify-center text-muted-foreground hover:text-primary transition-colors',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
            'rounded-full p-0.5',
            className
          )}
          aria-label={`O que é ${term}?`}
        >
          <HelpCircle className={iconSizes[iconSize]} />
        </button>
      </TooltipTrigger>
      <TooltipContent 
        side="top" 
        className="max-w-[280px] text-sm"
        sideOffset={5}
      >
        <p>{explanation}</p>
      </TooltipContent>
    </Tooltip>
  );
}

// Componente Label com Tooltip integrado
interface LabelWithHelpProps {
  htmlFor?: string;
  children: React.ReactNode;
  term?: keyof typeof FINANCIAL_TERMS;
  className?: string;
}

export function LabelWithHelp({ htmlFor, children, term, className }: LabelWithHelpProps) {
  return (
    <label 
      htmlFor={htmlFor}
      className={cn('flex items-center gap-1.5 text-sm font-medium', className)}
    >
      {children}
      {term && <HelpTooltip term={term} />}
    </label>
  );
}

export { FINANCIAL_TERMS };

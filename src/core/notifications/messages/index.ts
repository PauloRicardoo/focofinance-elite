import { metasMessages } from './metas';
import { cofrinhosMessages } from './cofrinhos';
import { dividasMessages } from './dividas';
import { resumoMensalMessages } from './resumoMensal';
import { gastosForaPadraoMessages } from './gastosForaPadrao';
import { datasComemorativasMessages } from './datasComemorativas';
// O index vai puxar o SEU arquivo novo de promoções automaticamente:
import { promocoesMessages } from './promocoes'; 

// --- UTILITÁRIOS --- 

/**
 * Escolhe aleatoriamente uma mensagem de um array.
 * Garante que o app não pareça um robô repetitivo.
 */
export function pickRandom(messages: string[] | undefined): string {
  if (!messages || messages.length === 0) return '';
  return messages[Math.floor(Math.random() * messages.length)];
}

/**
 * Substitui variáveis na mensagem.
 * Ex: formatMessage("Olá {name}", { name: "Ricardo" }) -> "Olá Ricardo"
 */
export function formatMessage(template: string, vars: Record<string, string | number>): string {
  let finalMsg = template;
  Object.entries(vars).forEach(([key, value]) => {
    // Substitui {key} pelo valor globalmente
    finalMsg = finalMsg.replace(new RegExp(`{${key}}`, 'g'), String(value));
  });
  return finalMsg; 
}

// --- EXPORTAÇÃO CENTRALIZADA (A "COLA") ---
// O motor vai ler ISSO AQUI. Para ele, é um bancão único.

export const MESSAGE_BANK = {
  metas: metasMessages,
  cofrinhos: cofrinhosMessages,
  dividas: dividasMessages,
  resumo: resumoMensalMessages,
  gastos: gastosForaPadraoMessages,
  datas: datasComemorativasMessages,
  promocoes: promocoesMessages // A sua versão rica entra aqui
};
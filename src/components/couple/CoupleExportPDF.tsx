// src/components/couple/CoupleExportPDF.tsx
// VERSÃO FINAL V2.2 - COMPATÍVEL COM STORE DE CASAL E BLINDADO CONTRA DATAS VAZIAS

import { useMemo, useState } from 'react';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore'; // ✅ Fonte correta de dados
import { useFinanceStore } from '@/core/store/useFinanceStore'; // Apenas para settings/locale
import { formatCurrency, formatDateShort } from '@/core/utils/helpers';
import { Button } from '@/components/ui/button';
import { FileDown, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface CoupleExportPDFProps {
  selectedMonth: string;
}

const PERSON_LABELS: Record<string, string> = {
  owner: 'Você',
  guest: 'Parceiro(a)'
};

export function CoupleExportPDF({ selectedMonth }: CoupleExportPDFProps) {
  const { groupData, activeGroupId } = useCoupleStore();
  const { settings } = useFinanceStore();
  const [isGenerating, setIsGenerating] = useState(false);

  // Se não houver dados, retorna null para não quebrar a UI
  if (!activeGroupId || !groupData) return null;

  // Mapeamento de IDs para nomes legíveis
  const myUid = groupData.owner?.uid;
  const partnerUid = groupData.guest?.uid || 'guest_pending';
  
  const user1Name = groupData.owner?.name?.split(' ')[0] || 'Você';
  const user2Name = groupData.guest?.name?.split(' ')[0] || 'Parceiro(a)';

  // Processamento de Dados (Memoizado)
  const reportData = useMemo(() => {
    if (!groupData) return null;

    // 1. DÍVIDAS (Vindas do Grupo)
    const sharedDebts = (groupData.debts || []).map(debt => {
        // Simulação de parcelas para o relatório (V2 simplificado)
        // Se a dívida não tiver installments detalhados, assumimos valor total
        const isActive = true; // Lógica de data poderia entrar aqui
        if (!isActive) return null;

        // Divisão Padrão 50/50 (Pode ser refinado se o debt tiver rules)
        const user1Share = debt.amount / 2;
        const user2Share = debt.amount / 2;

        return {
            name: debt.name,
            total: debt.amount,
            user1Share,
            user2Share,
            // Na V2, installments podem não estar populados detalhadamente ainda
            // Exibimos resumo
            status: 'Ativo'
        };
    }).filter(Boolean) as any[];

    // 2. ACERTOS (Settlements) - ✅ CORRIGIDO: Trava de segurança para createdAt inexistente
    const monthSettlements = (groupData.settlements || []).filter(s => {
       const dateStr = s?.createdAt || '';
       return dateStr.startsWith(selectedMonth) || dateStr.includes(selectedMonth);
    });

    // 3. TOTAIS E SALDO
    // Quem pagou quanto nas dívidas? (Assumindo que em V2 debts, quem pagou foi quem criou ou 'paidBy')
    // Simplificação: Vamos calcular o saldo baseado APENAS nos Acertos registrados no mês
    // Para um relatório contábil completo de debts, precisaríamos cruzar Transactions do grupo.
    
    // Total movimentado em acertos
    const totalSettled = monthSettlements.reduce((acc, s) => acc + (Number(s.amount) || 0), 0);
    
    const paidByOwner = monthSettlements
        .filter(s => s.paidBy === myUid || s.from === myUid)
        .reduce((acc, s) => acc + (Number(s.amount) || 0), 0);

    const paidByGuest = monthSettlements
        .filter(s => s.paidBy === partnerUid || s.from === partnerUid)
        .reduce((acc, s) => acc + (Number(s.amount) || 0), 0);

    // Saldo simples de acertos
    // (Lógica real dependeria das Transactions, aqui focamos no fluxo de caixa de settlements)
    const balance = paidByOwner - paidByGuest; 

    return {
        sharedDebts,
        monthSettlements,
        paidByOwner,
        paidByGuest,
        balance
    };
  }, [groupData, selectedMonth, myUid, partnerUid]);

  const handleExportPDF = () => {
    if (!reportData) return;
    
    setIsGenerating(true);
    
    try {
        const monthLabel = new Date(selectedMonth + '-01').toLocaleDateString('pt-BR', { 
            month: 'long', 
            year: 'numeric' 
        });

        // Template HTML
        const htmlContent = `
            <!DOCTYPE html>
            <html>
            <head>
            <meta charset="UTF-8">
            <title>Resumo Casal - ${monthLabel}</title>
            <style>
                body { font-family: sans-serif; color: #333; padding: 20px; max-width: 800px; margin: 0 auto; }
                .header { text-align: center; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 30px; }
                h1 { color: #ec4899; text-transform: uppercase; margin: 0; font-size: 24px; }
                h2 { color: #666; font-size: 16px; margin-top: 5px; font-weight: normal; }
                
                .cards { display: flex; gap: 20px; margin-bottom: 30px; }
                .card { flex: 1; background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 12px; padding: 15px; text-align: center; }
                .card-label { font-size: 10px; text-transform: uppercase; color: #6b7280; font-weight: bold; }
                .card-value { font-size: 20px; font-weight: bold; margin-top: 5px; color: #111; }
                
                .balance-box { background: #111827; color: white; padding: 20px; border-radius: 12px; text-align: center; margin-bottom: 40px; }
                .balance-value { font-size: 28px; font-weight: bold; margin-top: 5px; }
                .positive { color: #10b981; }
                .negative { color: #f59e0b; }

                table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
                th { background: #f3f4f6; text-align: left; padding: 10px; font-size: 10px; text-transform: uppercase; color: #4b5563; }
                td { padding: 10px; border-bottom: 1px solid #e5e7eb; }
                
                .footer { margin-top: 50px; border-top: 1px solid #eee; padding-top: 20px; text-align: center; font-size: 10px; color: #9ca3af; }
            </style>
            </head>
            <body>
                <div class="header">
                    <h1>Resumo Financeiro</h1>
                    <h2>Casal • ${monthLabel}</h2>
                </div>

                <div class="cards">
                    <div class="card">
                        <div class="card-label">Acertos por ${user1Name}</div>
                        <div class="card-value" style="color:#3b82f6;">${formatCurrency(reportData.paidByOwner, settings.locale, settings.currency)}</div>
                    </div>
                    <div class="card">
                        <div class="card-label">Acertos por ${user2Name}</div>
                        <div class="card-value" style="color:#a855f7;">${formatCurrency(reportData.paidByGuest, settings.locale, settings.currency)}</div>
                    </div>
                </div>

                <div class="balance-box">
                    <div class="card-label" style="color:#9ca3af;">Fluxo de Acertos</div>
                    <div class="balance-value ${reportData.balance >= 0 ? 'positive' : 'negative'}">
                        ${reportData.balance === 0 ? 'Tudo Equilibrado' : 
                          reportData.balance > 0 
                            ? `${user1Name} enviou +${formatCurrency(reportData.balance, settings.locale, settings.currency)}`
                            : `${user2Name} enviou +${formatCurrency(Math.abs(reportData.balance), settings.locale, settings.currency)}`
                        }
                    </div>
                </div>

                ${reportData.monthSettlements.length > 0 ? `
                <h3>Histórico de Transferências</h3>
                <table>
                    <thead>
                        <tr><th>Data</th><th>Quem Enviou</th><th>Valor</th><th>Descrição</th></tr>
                    </thead>
                    <tbody>
                        ${reportData.monthSettlements.map(s => `
                            <tr>
                                <td>${s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '-'}</td>
                                <td>${s.paidBy === myUid || s.from === myUid ? user1Name : user2Name}</td>
                                <td>${formatCurrency(s.amount, settings.locale, settings.currency)}</td>
                                <td>${s.description || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                ` : '<p style="text-align:center; color:#999;">Nenhum acerto registrado neste mês.</p>'}

                ${reportData.sharedDebts.length > 0 ? `
                <h3 style="margin-top:40px;">Dívidas Ativas do Grupo</h3>
                <table>
                    <thead>
                        <tr><th>Nome</th><th>Valor Total</th><th>Parte de ${user1Name}</th><th>Parte de ${user2Name}</th></tr>
                    </thead>
                    <tbody>
                        ${reportData.sharedDebts.map(d => `
                            <tr>
                                <td>${d.name}</td>
                                <td>${formatCurrency(d.total, settings.locale, settings.currency)}</td>
                                <td>${formatCurrency(d.user1Share, settings.locale, settings.currency)}</td>
                                <td>${formatCurrency(d.user2Share, settings.locale, settings.currency)}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
                ` : ''}

                <div class="footer">
                    Gerado automaticamente pelo FocoFinance em ${new Date().toLocaleString()}
                </div>
            </body>
            </html>
        `;

        const blob = new Blob([htmlContent], { type: 'text/html' });
        const url = URL.createObjectURL(blob);
        const printWindow = window.open(url, '_blank');
        
        if (printWindow) {
            printWindow.onload = () => printWindow.print();
        } else {
            // Fallback para download se popup for bloqueado
            const a = document.createElement('a');
            a.href = url;
            a.download = `Relatorio_Casal_${selectedMonth}.html`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            toast.success('Relatório baixado!');
        }
        
        URL.revokeObjectURL(url);

    } catch (error) {
        console.error(error);
        toast.error('Erro ao gerar relatório.');
    } finally {
        setIsGenerating(false);
    }
  };

  return (
    <Button 
        onClick={handleExportPDF} 
        variant="outline" 
        size="sm" 
        disabled={isGenerating}
        className="w-full sm:w-auto"
    >
      {isGenerating ? <Loader2 className="w-4 h-4 animate-spin mr-2"/> : <FileDown className="w-4 h-4 mr-2" />}
      Exportar Relatório
    </Button>
  );
}
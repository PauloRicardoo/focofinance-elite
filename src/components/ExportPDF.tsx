import { useFinanceStore } from '@/core/store/useFinanceStore';
import { formatCurrency } from '@/core/utils/helpers';
import { Button } from '@/components/ui/button';
import { FileText, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

export function ExportPDF() {
  const [isGenerating, setIsGenerating] = useState(false);

  const {
    user,
    debts,
    incomes,
    expenses,
  } = useFinanceStore() as any;

  const generatePDF = async () => {
    setIsGenerating(true);

    try {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();

      const monthName = now.toLocaleDateString('pt-BR', {
        month: 'long',
        year: 'numeric',
      });

      /* ==========================================
         CÁLCULOS MENSAIS (SEM STORE)
      ========================================== */

      const monthlyIncome = incomes.reduce((acc: number, i: any) => {
        return acc + Number(i.amount || 0);
      }, 0);

      const monthlyExpenses = expenses.reduce((acc: number, e: any) => {
        return acc + Number(e.amount || 0);
      }, 0);

      const monthlyDebtPayments = debts.reduce((acc: number, debt: any) => {
        const sumInstallments = (debt.installments || [])
          .filter((i: any) => {
            const due = new Date(i.dueDate);
            return (
              due.getMonth() === currentMonth &&
              due.getFullYear() === currentYear &&
              i.status !== 'paid'
            );
          })
          .reduce((sum: number, i: any) => sum + Number(i.value || 0), 0);

        return acc + sumInstallments;
      }, 0);

      const balance =
        monthlyIncome - monthlyExpenses - monthlyDebtPayments;

      /* ==========================================
         HTML DO PDF
      ========================================== */
      const htmlContent = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Relatório FocoFinance - ${monthName}</title>
  <style>
    body { font-family: Arial, sans-serif; padding: 40px; color: #333; }
    h1 { color: #8B5CF6; border-bottom: 2px solid #8B5CF6; padding-bottom: 10px; }
    h2 { color: #555; margin-top: 30px; }
    .summary { background: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
    .summary-item { text-align: center; }
    .summary-item .value { font-size: 24px; font-weight: bold; }
    .positive { color: #22c55e; }
    .negative { color: #ef4444; }
    table { width: 100%; border-collapse: collapse; margin-top: 15px; }
    th, td { padding: 10px; text-align: left; border-bottom: 1px solid #ddd; }
    th { background: #f5f5f5; }
    .footer { margin-top: 40px; text-align: center; color: #888; font-size: 12px; }
  </style>
</head>
<body>
  <h1>📊 Relatório Financeiro</h1>
  <p><strong>Usuário:</strong> ${user?.name || ''} | <strong>Período:</strong> ${monthName}</p>

  <div class="summary">
    <div class="summary-grid">
      <div class="summary-item">
        <div class="value positive">${formatCurrency(monthlyIncome, 'pt-BR', 'BRL')}</div>
        <div>Receitas</div>
      </div>
      <div class="summary-item">
        <div class="value negative">${formatCurrency(monthlyExpenses + monthlyDebtPayments, 'pt-BR', 'BRL')}</div>
        <div>Despesas</div>
      </div>
      <div class="summary-item">
        <div class="value ${balance >= 0 ? 'positive' : 'negative'}">${formatCurrency(balance, 'pt-BR', 'BRL')}</div>
        <div>Saldo</div>
      </div>
    </div>
  </div>

  <h2>💰 Receitas (${incomes.length})</h2>
  <table>
    <tr><th>Nome</th><th>Categoria</th><th>Valor</th></tr>
    ${incomes.map((i: any) =>
      `<tr><td>${i.name}</td><td>${i.category}</td><td>${formatCurrency(i.amount, 'pt-BR', 'BRL')}</td></tr>`
    ).join('')}
  </table>

  <h2>📋 Dívidas (${debts.length})</h2>
  <table>
    <tr><th>Nome</th><th>Parcelas</th><th>Total Pendente</th></tr>
    ${debts.map((d: any) => {
      const pending = (d.installments || []).filter((i: any) => i.status !== 'paid');
      const pendingValue = pending.reduce((sum: number, i: any) => sum + Number(i.value || 0), 0);
      return `<tr>
        <td>${d.name}</td>
        <td>${pending.length}/${d.installmentsCount}</td>
        <td>${formatCurrency(pendingValue, 'pt-BR', 'BRL')}</td>
      </tr>`;
    }).join('')}
  </table>

  <h2>🏠 Gastos Fixos (${expenses.length})</h2>
  <table>
    <tr><th>Nome</th><th>Categoria</th><th>Valor</th></tr>
    ${expenses.map((e: any) =>
      `<tr><td>${e.name}</td><td>${e.category}</td><td>${formatCurrency(e.amount, 'pt-BR', 'BRL')}</td></tr>`
    ).join('')}
  </table>

  <div class="footer">
    <p>Gerado por FocoFinance em ${new Date().toLocaleString('pt-BR')}</p>
    <p>Nível ${user?.level ?? '-'} | ${user?.xp ?? 0} XP</p>
  </div>
</body>
</html>
      `;

      const printWindow = window.open('', '_blank');
      if (!printWindow) {
        toast.error('Pop-up bloqueado. Permita pop-ups para exportar PDF.');
        return;
      }

      printWindow.document.write(htmlContent);
      printWindow.document.close();
      printWindow.focus();

      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);

      toast.success('PDF gerado! Use Ctrl+P para salvar.');
    } catch (err) {
      console.error(err);
      toast.error('Erro ao gerar PDF');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Button
      variant="outline"
      onClick={generatePDF}
      disabled={isGenerating}
      className="w-full justify-start"
    >
      {isGenerating ? (
        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
      ) : (
        <FileText className="w-4 h-4 mr-2" />
      )}
      Exportar PDF do Mês
    </Button>
  );
}

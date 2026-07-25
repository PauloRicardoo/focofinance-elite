// src/core/notifications/messages/metas.ts
// FocoFinance - Notification Message Bank (Text Engine V1.2 Pro)
// Versão Elite: Inclui Metas, Cofrinhos, Dívidas e Inteligência de Prazo.

export function pickRandom(messages: string[]): string {
  if (!messages || messages.length === 0) return '';
  return messages[Math.floor(Math.random() * messages.length)];
}

export function formatMessage(template: string, vars: Record<string, string | number>): string {
  let finalMsg = template;
  Object.entries(vars).forEach(([key, value]) => {
    finalMsg = finalMsg.replace(`{${key}}`, String(value));
  });
  return finalMsg;
}

export const MESSAGE_BANK = {
  goals: {
    // PROGRESSO (Marcos de conquista)
    progress: {
      10: [
        '🚀 {name} saiu do papel! Os primeiros 10% já foram.',
        '🌱 Todo grande sonho começa pequeno. 10% de {name} garantido!',
        '💡 Primeiro passo dado! {name} atingiu 10%.',
        '✅ Começou! Você já tem 10% da meta {name}.'
      ],
      25: [
        '💪 Pegando ritmo! 25% da meta {name} já foi.',
        '📈 Sua meta {name} chegou a 25%. Continue assim.',
        '🧱 Tijolo por tijolo. Você já tem um quarto de {name}.',
        '🔥 O cofrinho está enchendo! {name} bateu 25%.'
      ],
      50: [
        '🔥 Metade do caminho! {name} está em 50%.',
        '🎯 Meio caminho andado para {name}. Não pare agora!',
        '⚖️ 50% concluído. A visão de {name} está ficando real.',
        '👏 Ótimo trabalho! Você já tem metade de {name}.'
      ],
      75: [ 
        '👀 Reta final! {name} chegou a 75%.',
        '🏁 Falta muito pouco para {name}! 75% concluído.',
        '💎 A persistência compensa. {name} está quase lá (75%).',
        '🚀 Foco total! Só falta 25% para {name}.'
      ],
      100: [
        '🏆 META CONCLUÍDA! {name} é sua!',
        '🎉 Parabéns! Você completou a meta {name}.',
        '💰 Objetivo alcançado: {name}. Sensação incrível, né?',
        '🌟 Você conseguiu! {name} está 100% garantida.'
      ]
    },

    // ✅ CATEGORIA ADVISORY (NOVO: Inteligência de Cálculo de Prazo)
    // Usado para avisar o valor mínimo sugerido que você pediu
    advisory: {
      suggested: [
        "💡 Planejamento: Para realizar {name} até {date}, o ideal é guardar {amount} este mês.",
        "⚖️ Equilíbrio: Um depósito de {amount} garante a meta {name} no prazo certo.",
        "🎯 Foco no Alvo: O cálculo fechou! Guarde {amount} mensais para conquistar {name}.",
        "🚀 Não deixe o sonho esfriar: Aporte sugerido de {amount} para a meta {name}.",
        "📏 Guardando {amount} todo mês, {name} vira realidade em {date}."
      ],
      warning: [
        "⚠️ Alerta de Prazo: Se não guardar {amount} este mês, a meta {name} pode atrasar.",
        "📉 Ritmo abaixo do esperado: {name} precisa de ao menos {amount} para não sair da rota.",
        "🛑 Atenção: Para bater o prazo de {date}, você precisa acelerar {name} com {amount}."
      ]
    },

    abandoned: {
      30: [
        '💤 A meta {name} está dormindo há 30 dias. Vamos acordá-la?',
        '⏳ Faz 1 mês sem depósitos em {name}. Não desista do seu sonho.',
        '👀 A meta {name} sente sua falta. Que tal um depósito hoje?',
        '📉 30 dias sem progresso em {name}. O foco mudou?'
      ],
      60: [
        '🕸️ A meta {name} está parada há 2 meses. Ainda é prioridade?',
        '😕 Dois meses sem progresso em {name}. Deseja ajustar o prazo?',
        '📉 {name} ficou esquecida. Pequenos depósitos ajudam a retomar.',
        '🧊 {name} está congelada há 60 dias. Vamos aquecer esse sonho?'
      ]
    },
    deadline: {
      7: [
        '⏳ Atenção: Faltam 7 dias para o prazo de {name}.',
        '📅 Reta final para {name}: prazo encerra em uma semana.',
        '⚠️ O prazo de {name} está chegando ao fim. Vai dar tempo?'
      ],
      late: [
        '⚠️ A meta {name} passou do prazo. Quer ajustar a data?',
        '📅 O prazo de {name} venceu. Vamos replanejar?',
        '🛑 {name} está atrasada. Ajuste o valor ou a data no app.'
      ]
    }
  },

  // 🔥 COFRINHOS
  cofrinhos: {
    firstDeposit: [
      '🎉 Primeiro depósito no cofrinho {name}! Todo hábito começa assim.',
      '💰 O cofrinho {name} saiu do zero! Ótimo começo.',
      '🚀 Você iniciou o cofrinho {name}. Pequenos valores constroem grandes resultados.',
      '🌱 Primeiro valor guardado em {name}. Continue!',
      '👏 Boa! O cofrinho {name} já começou a crescer.'
    ],
    progress: {
      10: [
        '🪙 O cofrinho {name} começou a encher (10%).',
        '🌱 Primeiro nível alcançado no cofrinho {name}.',
        '👏 {name} já tem seus primeiros 10%.'
      ],
      25: [
        '💪 O cofrinho {name} chegou a 25%.',
        '📈 Um quarto do cofrinho {name} já está completo.',
        '🔥 Ritmo bom! {name} atingiu 25%.'
      ],
      75: [
        '🔥 O cofrinho {name} está quase lá! 75%.',
        '🏁 Reta final do cofrinho {name}.',
        '💎 Persistência total! {name} chegou a 75%.'
      ],
      90: [
        '🏁 Falta muito pouco para completar o cofrinho {name}!',
        '👀 Atenção: {name} está em 90%.',
        '🚀 Últimos depósitos para fechar o cofrinho {name}.'
      ]
    },
    inactive: {
      45: [
        '👀 O cofrinho {name} está parado há um tempo. Que tal retomar?',
        '⏳ Faz 45 dias sem depósitos em {name}.',
        '💡 Pequenos valores podem reativar o cofrinho {name}.'
      ],
      60: [
        '🧊 O cofrinho {name} está parado há 2 meses.',
        '📉 Dois meses sem movimento em {name}. Ainda faz sentido?',
        '⚠️ {name} ficou esquecido. Ajustar valor ou prazo pode ajudar.'
      ]
    }
  },

  // DÍVIDAS
  debts: {
    upcoming: {
      3: [
        '📅 {name} vence em 3 dias. Já separou o valor?',
        '👀 Lembrete: {name} vence logo (3 dias).',
        '💡 Organize-se: {name} vence em breve.'
      ],
      1: [
        '⏰ Amanhã vence {name}. Não esqueça!',
        '⚠️ Prepare o bolso: {name} vence amanhã.',
        '📝 Lembrete rápido: {name} é amanhã.'
      ]
    },
    due_today: [
      '⚠️ Hoje vence {name}. Pague agora e evite juros.',
      '📅 Dia de pagar {name}! Evite multas.',
      '💸 Vencimento hoje: {name}. Abra o app para resolver.',
      '🚨 Não deixe para depois: {name} vence hoje.'
    ],
    overdue: [
      '🚨 {name} está em ATRASO. Regularize para evitar juros altos.',
      '❌ Cuidado! {name} venceu e está correndo juros.',
      '⚠️ Atraso detectado em {name}. Priorize este pagamento.',
      '🛑 Pare a bola de neve: Pague {name} o quanto antes.'
    ],
    group: {
      today: [
        '⚠️ {count} contas vencem HOJE. Abra o app para organizar.',
        '📅 Dia cheio! Você tem {count} pagamentos para hoje.',
        '💸 Total de {count} contas vencendo agora. Evite esquecimentos.'
      ],
      tomorrow: [
        '⏰ Amanhã vencem {count} contas. Prepare-se.',
        '👀 {count} boletos para amanhã. Já conferiu o saldo?'
      ],
      upcoming: [
        '📅 {count} contas vencem em 3 dias.',
        '👀 Fique atento: {count} vencimentos próximos.'
      ]
    }
  },

  summary: {
    monthly_close: [
      '📊 O mês acabou! Veja como foram seus gastos.',
      '📈 Seu resumo mensal está pronto. Você gastou muito ou pouco?',
      '🧐 Hora da verdade: confira o fechamento do seu mês.',
      '📉 Relatório disponível: veja para onde foi seu dinheiro.'
    ],
    high_spending: [
      '⚠️ Alerta: Seus gastos estão acima da média este mês.',
      '💸 Cuidado, o ritmo de gastos acelerou.',
      '🛑 Atenção ao orçamento: gastos mais altos que o normal.'
    ]
  },

  dates: {
    '01-01': ['🎆 Feliz Ano Novo! Que tal começar sua primeira meta do ano?', '🥂 Ano novo, vida financeira nova. Vamos planejar?'],
    '02-14': ['💘 Valentine\'s Day! Já planejou o presente no "Modo Casal"?'],
    '03-08': ['🌹 Dia da Mulher! Parabéns pela força e independência financeira.'],
    '05-01': ['🛠️ Dia do Trabalho! Seu esforço constrói seus sonhos.'],
    '06-12': ['💘 Dia dos Namorados! O "Modo Casal" ajuda a planejar o jantar sem brigas.'],
    '08-11': ['👨 Dia dos Pais! Já preparou a lembrança?'],
    '09-07': ['🇧🇷 Independência! A melhor independência é a financeira.'],
    '10-12': ['🧸 Dia das Crianças! O futuro financeiro começa cedo.'],
    '11-15': ['🇧🇷 Proclamação da República. Um bom dia para proclamar "Dívida Zero".'],
    '11-29': ['🛍️ Black Friday chegando! Cuidado com as compras por impulso.'],
    '12-25': ['🎄 Feliz Natal! O melhor presente é uma vida financeira tranquila.', '🎁 Boas festas! Que suas metas se realizem.'],
    '12-31': ['🍾 Último dia do ano! Já revisou suas metas para o próximo?', '🎆 A contagem regressiva começou. Como fechou seu ano financeiro?']
  }
};
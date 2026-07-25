// Banco de Mensagens: DÍVIDAS E CONTAS (Versão Elite Anti-Robô)
// Estrutura mantida, conteúdo turbinado com variações de tom.

export const dividasMessages = {
  // LEMBRETES ANTECIPADOS
  upcoming: {
    // Faltam 3 dias
    3: [
      "📅 {name} vence em 3 dias. Já separou o valor?",
      "👀 Lembrete amigo: {name} vence logo (3 dias).",
      "Organização é tudo! {name} vence em 3 dias. Que tal agendar?",
      "Daqui a 3 dias vence {name}. Se pagar hoje, sobra paz de espírito.",
      "Não deixe para a última hora: {name} vence em 3 dias.",
      "O prazo de {name} está encurtando. Faltam 3 dias.",
      "Evite a correria: {name} vence em 3 dias.",
      "Psiu! {name} vence em 3 dias. Já está no seu radar?",
      "Dica de ouro: {name} vence em 3 dias. Planeje-se!",
      "Contagem regressiva: 3 dias para vencer {name}."
    ],
    // Falta 1 dia (Amanhã)
    1: [
      "⏰ Amanhã vence {name}. Não esqueça!",
      "⚠️ Prepare o bolso: {name} vence amanhã.",
      "É amanhã! {name} precisa ser paga para evitar problemas.",
      "Último aviso antes do vencimento de {name}. É amanhã!",
      "Não deixe virar abóbora! 🎃 {name} vence amanhã.",
      "Amanhã é o dia D para a conta {name}.",
      "Evite filas e stress: {name} vence amanhã.",
      "Seu 'eu do futuro' agradece se você lembrar que {name} vence amanhã.",
      "Já agendou? {name} vence amanhã sem falta.",
      "Amanhã a conta {name} vence. Esteja pronto!"
    ]
  },

  // VENCE HOJE (Urgência Máxima)
  due_today: [
    "⚠️ Hoje vence {name}. Pague agora e evite juros.",
    "📅 Dia de pagar {name}! Evite multas desnecessárias.",
    "💸 Vencimento hoje: {name}. Abra o app para resolver.",
    "🚨 ALERTA: {name} vence HOJE. Não deixe passar!",
    "Corre que dá tempo! {name} vence hoje.",
    "Dinheiro na mão? {name} vence hoje. Livre-se dela!",
    "Zero juros, zero estresse. Pague {name} hoje.",
    "Missão do dia: Liquidar a fatura de {name}.",
    "Tic-tac! ⏰ O prazo de {name} acaba hoje.",
    "Mantenha seu Score alto! Pague {name} hoje sem falta.",
    "Hoje é dia de dar tchau para a dívida {name}.",
    "Não deixe para amanhã o boleto que vence hoje ({name}).",
    "Evite aquela dor de cabeça de juros. {name} vence hoje!",
    "Prioridade máxima: Pagar {name} hoje.",
    "Seu bolso agradece se você pagar {name} hoje."
  ],

  // ATRASADO (Tom de Alerta/Preocupação)
  overdue: [
    "🚨 {name} está em ATRASO. Regularize para evitar juros altos.",
    "❌ Cuidado! {name} venceu e está correndo juros.",
    "🛑 Pare a bola de neve: Pague {name} o quanto antes.",
    "Ei... esqueceu de mim? 🥺 A conta {name} está atrasada!",
    "Dinheiro não aceita desaforo. Resolva {name} urgente!",
    "Opa, passou batido? {name} já venceu. Vamos regularizar?",
    "Juros são dinheiro jogado fora. Pague {name} agora!",
    "Ainda dá tempo de resolver. {name} está pendente.",
    "SOS Financeiro: {name} precisa de atenção imediata!",
    "Não ignore {name}. Ela não vai sumir sozinha (infelizmente).",
    "Dívida atrasada tira o sono. Pague {name} e durma tranquilo.",
    "Alerta Vermelho: {name} venceu. Estanque os juros!",
    "Vamos limpar essa pendência? {name} está esperando.",
    "Dica de amigo: Dívida velha custa caro. Quite {name}.",
    "Seu bolso está sangrando juros! 🩸 Corra para pagar {name}."
  ],

  // RESUMOS DE GRUPO (Várias contas no mesmo dia)
  group: {
    today: [
      "⚠️ {count} contas vencem HOJE. Organize-se.",
      "💸 Total de {count} contas vencendo agora. Evite esquecimentos.",
      "Dia cheio! Você tem {count} pagamentos para hoje.",
      "Combo de boletos: {count} contas vencem hoje.",
      "Hora de abrir a carteira: {count} contas vencendo hoje.",
      "Não perca a conta: {count} vencimentos hoje.",
      "Atenção total: {count} contas precisam ser pagas hoje."
    ],
    tomorrow: [
      "⏰ Amanhã vencem {count} contas. Prepare-se.",
      "👀 {count} boletos para amanhã. Já conferiu o saldo?",
      "Prepare o coração (e o bolso): {count} contas vencem amanhã.",
      "Amanhã o dia é longo: {count} vencimentos previstos.",
      "Antecipe-se: {count} contas vencem amanhã.",
      "Lembrete de lote: {count} contas para amanhã.",
      "Organize o caixa: {count} pagamentos agendados para amanhã."
    ]
  }
};
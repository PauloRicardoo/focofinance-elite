// src/core/utils/ocrParser.v4.ts
// PARSER OCR PROFISSIONAL PARA CUPONS FISCAIS BRASILEIROS
// versão robusta para produção

export interface ExtractedExpense {

  valor: number
  data: string
  estabelecimento: string
  pagamento: string
  categoria: string
  parcelas: number
  cnpj?: string
  bandeira?: string
  confidence: number

}

/* =================================
NORMALIZAÇÃO DE TEXTO
================================ */

function normalizeText(text: string): string {

  return text
    .replace(/\0/g, '')
    .replace(/[\u0000-\u001F]+/g, ' ')
    .replace(/[|\\]+/g, ' ')
    .replace(/[—–]/g, '-')
    .replace(/[ \t]+/g, ' ')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()

}

/* =================================
CORREÇÃO OCR INTELIGENTE
================================ */

function fixCommonOcr(text: string) {

  return text
    .toUpperCase()

    .replace(/T0TAL/g, 'TOTAL')
    .replace(/VAL0R/g, 'VALOR')
    .replace(/PAG0/g, 'PAGO')

    .replace(/\bPlX\b/g, 'PIX')
    .replace(/\bP1X\b/g, 'PIX')

}

/* =================================
CNPJ
================================ */

function detectCNPJ(text: string) {

  const m = text.match(/\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}/)

  return m ? m[0] : undefined

}

/* =================================
VALORES MONETÁRIOS
================================ */

function parseMoney(str: string) {

  if (!str) return 0

  let s = str
    .replace(/\./g, '')
    .replace(',', '.')

  const n = parseFloat(s)

  if (!Number.isFinite(n)) return 0

  if (n > 100000) return 0

  return n

}

function findMoneyCandidates(text: string) {

  const regex = /(?:R\$)?\s*\d+[.,]\d{2}/g

  return [...text.matchAll(regex)].map(x => x[0])

}

/* =================================
TOTAL
================================ */

const TOTAL_WORDS = [

  "TOTAL",
  "VALOR TOTAL",
  "VALOR A PAGAR",
  "TOTAL A PAGAR",
  "VALOR PAGO",
  "TOTAL COMPRA",
  "TOTAL GERAL",
  "VALOR FINAL"

]

function detectTotal(text: string) {

  const upper = text.toUpperCase()

  for (const kw of TOTAL_WORDS) {

    const idx = upper.indexOf(kw)

    if (idx !== -1) {

      const slice = text.slice(idx, idx + 60)

      const nums = findMoneyCandidates(slice)

      if (nums.length) {

        const v = parseMoney(nums[0])

        if (v > 0) return v

      }

    }

  }

  const candidates = findMoneyCandidates(text)

  if (!candidates.length) return 0

  const values = candidates.map(parseMoney)

  return values[values.length - 1]

}

/* =================================
DATA
================================ */

function detectDate(text: string) {

  const matches = [...text.matchAll(/(\d{2})[\/\-\.](\d{2})[\/\-\.](\d{2,4})/g)]

  if (!matches.length)
    return new Date().toISOString().split('T')[0]

  const last = matches[matches.length - 1]

  let [_, d, m, y] = last

  if (y.length === 2) y = `20${y}`

  return `${y}-${m}-${d}`

}

/* =================================
ESTABELECIMENTO
================================ */

function detectStore(lines: string[]) {

  const blacklist = [

    "CNPJ",
    "CPF",
    "ICMS",
    "ITEM",
    "CODIGO",
    "TELEFONE",
    "RUA",
    "AV",
    "AVENIDA",
    "ROD",
    "BR",
    "KM",
    "CUPOM",
    "DOCUMENTO"

  ]

  let best = ""
  let score = 0

  for (const line of lines.slice(0, 10)) {

    const up = line.toUpperCase()

    if (blacklist.some(b => up.includes(b))) continue

    const letters = (up.match(/[A-Z]/g) || []).length
    const digits = (up.match(/\d/g) || []).length

    const ratio = letters / (letters + digits + 1)

    const sc = ratio * line.length

    if (sc > score) {

      score = sc
      best = up

    }

  }

  return best || "ESTABELECIMENTO DESCONHECIDO"

}

/* =================================
BANDEIRA CARTÃO
================================ */

function detectCardBrand(text: string) {

  const brands = [

    "VISA",
    "MASTERCARD",
    "ELO",
    "AMEX",
    "HIPERCARD"

  ]

  const upper = text.toUpperCase()

  for (const b of brands) {

    if (upper.includes(b)) return b

  }

  return undefined

}

/* =================================
PAGAMENTO
================================ */

function detectPayment(text: string) {

  const upper = text.toUpperCase()

  let pagamento = "NAO IDENTIFICADO"
  let parcelas = 1

  if (/PIX/.test(upper))
    pagamento = "PIX"

  else if (/DEBITO/.test(upper))
    pagamento = "DEBITO"

  else if (/CREDITO|CARTAO/.test(upper))
    pagamento = "CARTAO"

  else if (/DINHEIRO|ESPECIE/.test(upper))
    pagamento = "DINHEIRO"

  const parcelMatch = upper.match(/(\d{1,2})\s*X|(\d{1,2})\s*PARCELA/)

  if (parcelMatch) {

    const p = parcelMatch[1] || parcelMatch[2]

    parcelas = parseInt(p)

  }

  return { pagamento, parcelas }

}

/* =================================
CATEGORIAS
================================ */

const CATEGORY_MAP = [

  {
    cat: "Combustivel",
    keys: ["POSTO", "IPIRANGA", "SHELL", "PETROBRAS", "GASOLINA", "ETANOL", "DIESEL"]
  },

  {
    cat: "Mercado",
    keys: ["SUPERMERCADO", "MERCADO", "ASSAI", "CARREFOUR", "ATACADAO"]
  },

  {
    cat: "Farmacia",
    keys: ["DROGARIA", "FARMACIA", "DROGASIL", "RAIA"]
  },

  {
    cat: "Alimentacao",
    keys: ["RESTAURANTE", "LANCHONETE", "PIZZARIA", "PADARIA"]
  },

  {
    cat: "Transporte",
    keys: ["UBER", "99", "TAXI"]
  },

  {
    cat: "Servicos Digitais",
    keys: ["NETFLIX", "SPOTIFY", "APPLE", "GOOGLE"]
  }

]

function detectCategory(text: string) {

  const upper = text.toUpperCase()

  for (const c of CATEGORY_MAP) {

    if (c.keys.some(k => upper.includes(k)))
      return c.cat

  }

  return "Outros"

}

/* =================================
CONFIDENCE SCORE
================================ */

function calculateConfidence(

  valor: number,
  estabelecimento: string,
  pagamento: string,
  data: string

) {

  let score = 0

  if (valor > 0) score += 0.4

  if (estabelecimento !== "ESTABELECIMENTO DESCONHECIDO")
    score += 0.2

  if (pagamento !== "NAO IDENTIFICADO")
    score += 0.2

  if (data) score += 0.2

  return score

}

/* =================================
PARSER PRINCIPAL
================================ */

export function parseReceiptText(raw: string): ExtractedExpense {

  const normalized = normalizeText(raw)

  const cleaned = fixCommonOcr(normalized)

  const lines = cleaned
    .split(/\n/)
    .map(l => l.trim())
    .filter(Boolean)

  const bigText = lines.join(" ")

  const valor = detectTotal(bigText)

  const data = detectDate(bigText)

  const estabelecimento = detectStore(lines)

  const { pagamento, parcelas } = detectPayment(bigText)

  const categoria = detectCategory(bigText + " " + estabelecimento)

  const cnpj = detectCNPJ(bigText)

  const bandeira = detectCardBrand(bigText)

  const confidence = calculateConfidence(
    valor,
    estabelecimento,
    pagamento,
    data
  )

  return {

    valor: Number(valor.toFixed(2)),
    data,
    estabelecimento,
    pagamento,
    categoria,
    parcelas,
    cnpj,
    bandeira,
    confidence

  }

}
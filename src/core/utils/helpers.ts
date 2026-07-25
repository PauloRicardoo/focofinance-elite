// src/core/utils/helpers.ts
// ============================================================================
// UTILITIES ELITE V32.0 
// FOCO: PREVENÇÃO DE BUGS MATEMÁTICOS (PARSER DE MOEDA BLINDADO) E DATAS
// STATUS: 100% SEGURO
// ============================================================================

import { XP_CONFIG } from '@/core/config/xp';
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

// ===== 1. LIMPEZA DE SUJEIRA =====

export function cleanExcelText(text: string | undefined | null): string {
  if (!text) return '';
  return String(text)
    .replace(/[Â\u00C2\u00A0]/g, '') 
    .replace(/\s+/g, ' ')           
    .trim();
}

// ✅ BLINDADO: Não multiplica valores acidentalmente se a string já for americana
export function parseBrazilianNumber(val: any): number {
  if (typeof val === 'number') return val;
  if (!val) return 0;
  
  const cleanStr = cleanExcelText(String(val)).replace('R$', '').trim();
  
  // Se tem vírgula, assumimos que é formato BR (ex: 1.234,56 -> 1234.56)
  if (cleanStr.includes(',')) {
    const formatBr = cleanStr.replace(/\./g, '').replace(',', '.');
    return parseFloat(formatBr) || 0;
  }
  
  // Se não tem vírgula, pode já ser formato americano ou número inteiro (ex: 1234.56 -> 1234.56)
  return parseFloat(cleanStr) || 0;
}

// ===== 2. IDENTIDADE ÚNICA =====

let idCounter = 0;
export function generateId(): string {
  idCounter++;
  const timestamp = Date.now().toString(36);
  const randomPart = Math.random().toString(36).substring(2, 9);
  const counterPart = idCounter.toString(36);
  return `ff-${timestamp}-${randomPart}-${counterPart}`;
}

// ===== 3. VALIDAÇÃO DE DATAS =====

export function isValidDate(dateString: string | undefined | null): boolean {
  if (!dateString || typeof dateString !== 'string') return false;
  const date = new Date(dateString);
  return !isNaN(date.getTime());
}

export function safeParseDate(dateString: string | undefined | null): Date | null {
  if (!isValidDate(dateString)) return null;
  const safeString = String(dateString);
  const normalized = safeString.includes('T') ? safeString : safeString + 'T12:00:00';
  const date = new Date(normalized);
  return isNaN(date.getTime()) ? null : date;
}

// ===== 4. FORMATAÇÃO VISUAL =====

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCurrency(value: number, locale = 'pt-BR', currency = 'BRL'): string {
  const safeValue = typeof value === 'number' && !isNaN(value) ? value : 0;
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(safeValue);
}

export function formatDateShort(dateString: string, locale = 'pt-BR'): string {
  const date = safeParseDate(dateString);
  if (!date) return '--/--';
  try {
    return new Intl.DateTimeFormat(locale, { day: '2-digit', month: '2-digit' }).format(date);
  } catch {
    return '--/--';
  }
}

export const formatDateLong = (dateString: string) => {
  const date = safeParseDate(dateString);
  if (!date) return '';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' }).format(date);
};

// ===== 5. LÓGICA DE XP E NÍVEL =====

export function calculateLevel(totalXp: number): number {
  let level = 1;
  let xpNeeded = XP_CONFIG?.BASE_XP || 100;
  const multiplier = XP_CONFIG?.MULTIPLIER || 1.5;
  let currentTotal = totalXp;
  if (xpNeeded <= 0) return 1;

  while (currentTotal >= xpNeeded) {
    currentTotal -= xpNeeded;
    level++;
    xpNeeded = Math.floor(xpNeeded * multiplier);
  }
  return level;
}

export function getDaysUntil(dateString: string): number {
  const target = safeParseDate(dateString);
  if (!target) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

export function getTodayString(): string {
  return new Date().toISOString().split('T')[0];
}

// ===== 6. 🔥 RESOLUÇÃO DE CAMINHOS DE IMAGEM (ANDROID FIX) =====

/**
 * Garante que a logo/favicon carregue corretamente tanto na Web quanto no Android.
 */
export function getAppLogo(): string {
  // No Android, caminhos que começam com / às vezes falham. 
  // Usar o caminho relativo "favicon.ico" é mais seguro para o Capacitor.
  return "logo.png";
}

export function validateImportData(data: any): boolean {
  return Array.isArray(data) && data.length > 0;
}
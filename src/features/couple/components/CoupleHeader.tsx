// src/components/couple/CoupleHeader.tsx
// VERSÃO FINAL V3.2 — status/identidade do grupo + tipagem + campos corretos (photoUrl)

import {
  History,
  Settings,
  Wallet,
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  Heart,
  Loader2,
  Share2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { formatCurrency } from '@/core/utils/helpers';
import { useCoupleStore } from '@/features/couple/store/useCoupleStore';
import { cn } from '@/lib/utils';

type CoupleHeaderSummary = {
  total?: number; // total do mês
  paid?: number; // pago do mês
  progress?: number; // 0..100
  settlementBalance?: number; // saldo interno (positivo = receber, negativo = deve)
  previousBalance?: number; // opcional (mês anterior)
};

interface CoupleHeaderProps {
  summary: CoupleHeaderSummary;
  settings: { locale: string; currency: string };
  onOpenSettings: () => void;
  onOpenHistory: () => void;
  onOpenSettlement: () => void;
}

export function CoupleHeader({
  summary,
  onOpenSettings,
  onOpenHistory,
  onOpenSettlement,
  settings
}: CoupleHeaderProps) {
  const { groupData, activeGroupId } = useCoupleStore();

  if (!groupData) return null;

  const owner = groupData.owner;
  const guest = groupData.guest;
  const isWaiting = !guest;

  // Dados financeiros
  const totalMonth = Number(summary?.total ?? 0);
  const totalPaid = Number(summary?.paid ?? 0);
  const progressRaw = Number(summary?.progress ?? 0);
  const progress = Number.isFinite(progressRaw) ? Math.min(100, Math.max(0, progressRaw)) : 0;

  const settlement = Number(summary?.settlementBalance ?? 0);
  const previous = Number(summary?.previousBalance ?? 0);

  const isReceiving = settlement > 0.05;
  const isOwing = settlement < -0.05;
  const isSettled = Math.abs(settlement) <= 0.05;

  const ownerFirst = (owner?.name || 'Owner').split(' ')[0];
  const guestFirst = (guest?.name || 'Guest').split(' ')[0];

  const copyCode = async () => {
    if (!activeGroupId) return;
    try {
      await navigator.clipboard.writeText(activeGroupId);
      // Se quiser toast aqui, me fala e eu adiciono.
    } catch {
      // ignorar (alguns browsers bloqueiam)
    }
  };

  return (
    <div className="space-y-4 pt-2">
      {/* LINHA 1: TÍTULO E MENU */}
      <div className="flex items-center justify-between px-1">
        <div className="flex flex-col justify-center">
          <div className="flex items-center gap-2">
            <h1 className="font-display font-black text-xl tracking-tighter text-white uppercase leading-none">
              Gestão a Dois
            </h1>
            <div className="flex h-2 w-2 relative">
              <span
                className={cn(
                  'animate-ping absolute inline-flex h-full w-full rounded-full opacity-75',
                  isWaiting ? 'bg-amber-400' : 'bg-emerald-400'
                )}
              />
              <span
                className={cn(
                  'relative inline-flex rounded-full h-2 w-2',
                  isWaiting ? 'bg-amber-500' : 'bg-emerald-500'
                )}
              />
            </div>
          </div>

          <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-[0.15em] leading-tight">
            {isWaiting ? 'Aguardando Parceiro' : 'Conectado'}
          </p>
        </div>

        <div className="flex gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl bg-zinc-900 border border-white/5 hover:bg-white/10 text-zinc-400"
            onClick={onOpenHistory}
          >
            <History className="w-4 h-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 rounded-xl bg-zinc-900 border border-white/5 hover:bg-white/10 text-primary"
            onClick={onOpenSettings}
          >
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* LINHA 2: IDENTIDADE DO GRUPO */}
      <div className="flex items-center justify-between bg-zinc-900/50 p-3 rounded-2xl border border-white/5">
        <div className="flex items-center gap-3">
          {/* Avatares */}
          <div className="flex -space-x-3">
            <Avatar className="w-10 h-10 border-2 border-zinc-950 shadow-lg">
              <AvatarImage src={owner?.photoUrl || ''} className="object-cover" />
              <AvatarFallback className="bg-zinc-800 text-[10px] font-bold">
                {ownerFirst?.[0] || 'O'}
              </AvatarFallback>
            </Avatar>

            {isWaiting ? (
              <div className="w-10 h-10 rounded-full border-2 border-zinc-950 bg-zinc-800 border-dashed flex items-center justify-center text-muted-foreground">
                <Loader2 className="w-4 h-4 animate-spin" />
              </div>
            ) : (
              <Avatar className="w-10 h-10 border-2 border-zinc-950 shadow-lg opacity-90">
                <AvatarImage src={guest?.photoUrl || ''} className="object-cover" />
                <AvatarFallback className="bg-zinc-800 text-[10px] font-bold">
                  {guestFirst?.[0] || 'G'}
                </AvatarFallback>
              </Avatar>
            )}
          </div>

          {/* Textos */}
          <div className="flex flex-col">
            <span className="text-xs font-black text-white">
              {ownerFirst} <span className="text-muted-foreground">&</span> {isWaiting ? '...' : guestFirst}
            </span>

            {isWaiting ? (
              <button
                onClick={copyCode}
                className="flex items-center gap-1 text-[9px] font-bold text-amber-500 hover:text-amber-400 transition-colors"
              >
                <Copy size={10} /> Cód: {activeGroupId || '------'}
              </button>
            ) : (
              <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-500">
                <Heart size={10} fill="currentColor" /> Grupo Ativo
              </span>
            )}
          </div>
        </div>

        {/* Botão de convidar (se esperando) */}
        {isWaiting && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 text-[10px] font-bold gap-2"
            onClick={copyCode}
          >
            <Share2 size={12} /> Convidar
          </Button>
        )}
      </div>

      {/* LINHA 3: CARD FINANCEIRO */}
      <div className="glass-card p-5 rounded-3xl border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />

        <div className="relative z-10 space-y-5">
          {/* TOTAL DO MÊS */}
          <div className="flex justify-between items-end">
            <div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-1 flex items-center gap-1">
                <Wallet className="w-3 h-3" /> Despesas Totais
              </p>
              <p className="text-2xl font-black text-white tracking-tight">
                {formatCurrency(totalMonth, settings.locale, settings.currency)}
              </p>
            </div>

            <div className="text-right">
              <p className="text-3xl font-black text-white/10 absolute right-0 top-0 -mt-2 -mr-2">
                {progress.toFixed(0)}%
              </p>

              <div className="flex items-center gap-2 bg-zinc-950/30 px-2 py-1 rounded-lg border border-white/5">
                <CheckCircle2 className={cn('w-3 h-3', progress >= 100 ? 'text-emerald-500' : 'text-primary')} />
                <span className={cn('text-xs font-bold', progress >= 100 ? 'text-emerald-500' : 'text-primary')}>
                  {progress >= 100 ? 'Quitado' : 'Pago'}
                </span>
              </div>
            </div>
          </div>

          {/* PROGRESSO */}
          <div className="space-y-1.5">
            <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden border border-white/5">
              <div
                className={cn(
                  'h-full transition-all duration-1000 ease-out',
                  progress >= 100 ? 'bg-emerald-500' : 'bg-primary'
                )}
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="flex justify-between text-[9px] font-bold uppercase text-muted-foreground">
              <span>Pago: {formatCurrency(totalPaid, settings.locale, settings.currency)}</span>
              <span>Falta: {formatCurrency(Math.max(0, totalMonth - totalPaid), settings.locale, settings.currency)}</span>
            </div>
          </div>

          <div className="h-px bg-white/5 w-full" />

          {/* ACERTO INTERNO */}
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <p className="text-[9px] font-bold text-muted-foreground uppercase">Balanço do Casal</p>

              {isSettled ? (
                <p className="text-xs font-black text-emerald-500 uppercase flex items-center gap-1">
                  <CheckCircle2 size={12} /> Tudo certo
                </p>
              ) : isReceiving ? (
                <p className="text-xs font-black text-emerald-400 uppercase">Você recebe</p>
              ) : (
                <p className="text-xs font-black text-amber-500 uppercase">Você deve</p>
              )}

              {Math.abs(previous) > 0.05 && (
                <p className="text-[8px] text-zinc-600 font-bold mt-0.5">Inc. mês anterior</p>
              )}
            </div>

            {!isSettled ? (
              <button
                onClick={onOpenSettlement}
                className={cn(
                  'px-4 py-2 rounded-xl border flex items-center gap-2 transition-all active:scale-95 shadow-lg',
                  isReceiving
                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500 hover:bg-emerald-500/20'
                    : 'bg-amber-500/10 border-amber-500/20 text-amber-500 hover:bg-amber-500/20'
                )}
              >
                <ArrowRightLeft className="w-4 h-4" />
                <span className="font-black text-sm">
                  {formatCurrency(Math.abs(settlement), settings.locale, settings.currency)}
                </span>
              </button>
            ) : (
              <div className="px-4 py-2 rounded-xl bg-zinc-800/50 border border-white/5 text-muted-foreground font-bold text-xs uppercase">
                Zerado
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

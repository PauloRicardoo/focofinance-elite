// src/components/AvatarUpload.tsx
// ============================================================================
// UPLOAD DE AVATAR ELITE V30.0 — DENSITY & CAPACITY EXPANSION
// FOCO: POSIÇÃO CORRIGIDA, NOVOS ÍCONES E OPÇÃO "NENHUM"
// ============================================================================

import { useState, useRef } from 'react';
import { useAvatar } from '@/hooks/useAvatar';
import { useFinanceStore } from '@/core/store/useFinanceStore';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { playClick, playSound } from '@/lib/sounds';
import { 
  Camera, X, Check, Loader2,
  Star, Crown, Zap, Heart, Gem, Flame, 
  Trophy, Rocket, BadgeDollarSign, Sparkles,
  Ban, Shield, Medal // ✅ Novos ícones importados
} from 'lucide-react';
import { toast } from 'sonner';
import defaultAvatar from '@/assets/default-avatar.png';

// ✅ Lista de Ícones para Seleção (Com opção "Nenhum" e novos ícones)
const OVERLAY_ICONS: { id: string; icon: React.ElementType; label: string; color: string }[] = [
  { id: 'none',      icon: Ban,             label: 'Nenhum',    color: 'text-zinc-500' }, // Opção de remover
  { id: 'star',      icon: Star,            label: 'Estrela',   color: 'text-yellow-500' },
  { id: 'crown',     icon: Crown,           label: 'Coroa',     color: 'text-amber-500' },
  { id: 'shield',    icon: Shield,          label: 'Escudo',    color: 'text-slate-400' },
  { id: 'medal',     icon: Medal,           label: 'Medalha',   color: 'text-yellow-600' },
  { id: 'lightning', icon: Zap,             label: 'Raio',      color: 'text-blue-500' },
  { id: 'heart',     icon: Heart,           label: 'Coração',   color: 'text-red-500' },
  { id: 'diamond',   icon: Gem,             label: 'Diamante',  color: 'text-cyan-400' },
  { id: 'fire',      icon: Flame,           label: 'Fogo',      color: 'text-orange-500' },
  { id: 'trophy',    icon: Trophy,          label: 'Troféu',    color: 'text-yellow-400' },
  { id: 'rocket',    icon: Rocket,          label: 'Foguete',   color: 'text-purple-500' },
  { id: 'money',     icon: BadgeDollarSign, label: 'Dinheiro',  color: 'text-emerald-500' },
  { id: 'sparkles',  icon: Sparkles,        label: 'Brilho',    color: 'text-indigo-400' },
];

interface AvatarUploadProps {
  onClose?: () => void;
}

export function AvatarUpload({ onClose }: AvatarUploadProps) {
  const { user } = useFinanceStore();
  const { 
    uploadAvatar, 
    changeOverlayIcon, 
    clearAvatar,
    currentIcon,
    hasCustomAvatar
  } = useAvatar();
  
  const [isUploading, setIsUploading] = useState(false);
  // Se não tiver ícone salvo, marca 'none' como padrão
  const [selectedIcon, setSelectedIcon] = useState<string>(currentIcon || 'none');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      playSound('error' as any);
      toast.error('Selecione uma imagem válida (JPG, PNG, WEBP)');
      return;
    }

    if (file.size > 20 * 1024 * 1024) {
      playSound('error' as any);
      toast.error('A imagem excede o novo limite de 20MB. Reduza o tamanho.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPreviewUrl(event.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleUpload = async () => {
    playClick(); 
    const file = fileInputRef.current?.files?.[0];
    
    setIsUploading(true);
    try {
      if (file) {
        // Se o usuário selecionou 'none', passamos string vazia para o banco limpar
        const iconToSave = selectedIcon === 'none' ? '' : selectedIcon;
        const success = await uploadAvatar(file, iconToSave);
        if (!success) throw new Error('Falha ao processar a imagem. Tente novamente.');
      } 
      else if (selectedIcon !== currentIcon) {
        const iconToSave = selectedIcon === 'none' ? '' : selectedIcon;
        await changeOverlayIcon(iconToSave);
      }

      playSound('success'); 
      toast.success('Seu perfil foi atualizado!');
      onClose?.();
    } catch (error) {
      console.error('Upload failed:', error);
      playSound('error' as any);
      toast.error('Ocorreu um erro ao salvar o seu avatar.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleIconChange = (iconId: string) => {
    playClick(); 
    setSelectedIcon(iconId);
  };

  const handleClear = async () => {
    playClick();
    await clearAvatar();
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setSelectedIcon('none'); // Reseta o ícone ao limpar a foto
    playSound('delete' as any);
    toast.success('Avatar removido do sistema.');
  };

  const displayImage = previewUrl || user.avatarImage || defaultAvatar;
  
  const SelectedIconComponent = OVERLAY_ICONS.find(i => i.id === selectedIcon)?.icon || Star;
  const selectedIconColor = OVERLAY_ICONS.find(i => i.id === selectedIcon)?.color || 'text-yellow-500';

  return (
    <div className="space-y-6">
      {/* Avatar Preview */}
      <div className="flex flex-col items-center gap-4">
        <div className="relative group cursor-pointer" onClick={() => { playClick(); fileInputRef.current?.click(); }}>
          <img
            src={displayImage}
            alt="Avatar"
            className="w-32 h-32 rounded-full object-cover border-4 border-primary/30 shadow-lg transition-transform active:scale-95"
          />
          
          {/* ✅ Overlay Icon Preview (SÓ MOSTRA SE NÃO FOR "NENHUM") */}
          {selectedIcon !== 'none' && (
            // A classe "-bottom-2 -right-2" joga o ícone para fora da foto, e "w-8 h-8" deixa ele menor
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-background border-2 border-border flex items-center justify-center shadow-xl">
              <SelectedIconComponent className={cn("w-4 h-4 fill-current", selectedIconColor)} />
            </div>
          )}

          {/* Upload Button Overlay */}
          <div className="absolute inset-0 rounded-full bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            <Camera className="w-8 h-8 text-white" />
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileSelect}
          className="hidden"
        />

        <Button
          variant="outline"
          size="sm"
          onClick={() => { playClick(); fileInputRef.current?.click(); }}
          className="rounded-[20px] font-black uppercase tracking-widest text-[10px] border-border hover:bg-black/5 dark:hover:bg-white/5"
        >
          <Camera className="w-4 h-4 mr-2 text-primary" />
          Escolher Nova Foto
        </Button>
      </div>

      {/* Overlay Icon Selector */}
      <div className="space-y-2 bg-black/5 dark:bg-zinc-950/50 p-4 rounded-[24px] border border-black/5 dark:border-white/5">
        <p className="text-xs font-black uppercase tracking-widest text-foreground text-center">Status Visual</p>
        <p className="text-[10px] text-muted-foreground text-center font-bold italic">
          Defina um selo para acompanhar sua foto (ou deixe sem).
        </p>
        
        {/* Adicionei scroll-y na grid caso o celular seja pequeno */}
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 mt-4 max-h-40 overflow-y-auto scrollbar-hide p-1">
          {OVERLAY_ICONS.map((item) => (
            <button
              key={item.id}
              onClick={() => handleIconChange(item.id)}
              className={cn(
                'flex flex-col items-center justify-center gap-1.5 p-2 rounded-xl border-2 transition-all aspect-square active:scale-90',
                selectedIcon === item.id
                  ? 'border-primary bg-primary/10 shadow-inner'
                  : 'border-transparent hover:border-black/10 dark:hover:border-white/10 hover:bg-black/5 dark:hover:bg-white/5'
              )}
            >
              <item.icon className={cn("w-5 h-5 sm:w-6 sm:h-6 fill-current", item.color)} />
              <span className="text-[8px] font-black uppercase tracking-widest text-muted-foreground hidden sm:block truncate w-full text-center">
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        {hasCustomAvatar && (
          <Button
            variant="outline"
            onClick={handleClear}
            className="flex-1 h-14 rounded-[20px] border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white transition-all font-black uppercase text-[10px] tracking-widest"
          >
            <X className="w-4 h-4 mr-2" />
            Remover
          </Button>
        )}
        
        <Button
          onClick={handleUpload}
          disabled={isUploading}
          className="flex-1 h-14 rounded-[20px] bg-primary text-black font-black uppercase tracking-widest text-xs shadow-lg active:scale-95 transition-all"
        >
          {isUploading ? (
            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
          ) : (
            <Check className="w-5 h-5 mr-2" strokeWidth={3} />
          )}
          {isUploading ? 'Salvando...' : 'Confirmar'}
        </Button>
      </div>
    </div>
  );
}
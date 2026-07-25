// src/hooks/useAvatar.ts
// FocoFinance - Avatar Hook (Corrigido V3)
// Correção: Sincronia entre Foto e Ícone para evitar overwrite
// ✅ Ajustado para o schema do User em src/core/types/finance.ts:
// - usa avatarImage (não avatar)
// - mantém avatarIcon

import { useState, useEffect, useCallback } from 'react';
import { saveAvatar, getAvatar, createCompositeAvatar, StoredAvatar } from '@/lib/indexedDB';
import { useFinanceStore } from '@/core/store/useFinanceStore';

// Tipos permitidos
export type OverlayIcon =
  | 'star'
  | 'crown'
  | 'lightning'
  | 'heart'
  | 'diamond'
  | 'fire'
  | 'trophy'
  | 'rocket'
  | 'money'
  | 'sparkles'
  | string;

export function useAvatar() {
  const [avatarData, setAvatarData] = useState<StoredAvatar | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { updateUser } = useFinanceStore();

  // Carrega dados iniciais
  useEffect(() => {
    async function load() {
      try {
        const saved = await getAvatar();
        if (saved) {
          setAvatarData(saved);

          // Sincroniza store global (schema novo: avatarImage)
          updateUser({
            avatarImage: saved.compositeImage || saved.imageData || '',
            avatarIcon: saved.overlayIcon
          });
        }
      } catch (error) {
        console.error('Failed to load avatar:', error);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [updateUser]);

  // uploadAvatar aceita o 'activeIcon' como parâmetro obrigatório
  const uploadAvatar = useCallback(
    async (file: File, activeIcon: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const reader = new FileReader();

        reader.onload = async (e) => {
          const imageData = e.target?.result as string;

          try {
            // Cria a imagem composta usando a FOTO NOVA + ÍCONE SELECIONADO
            const compositeImage = await createCompositeAvatar(imageData, activeIcon);

            const newAvatarData: StoredAvatar = {
              id: 'user-avatar',
              imageData, // foto pura
              overlayIcon: activeIcon, // ícone escolhido
              compositeImage, // fusão
              updatedAt: new Date().toISOString()
            };

            await saveAvatar(newAvatarData);
            setAvatarData(newAvatarData);

            // Atualiza o app todo (schema novo: avatarImage)
            updateUser({
              avatarImage: compositeImage,
              avatarIcon: activeIcon
            });

            resolve(true);
          } catch (error) {
            console.error('Failed to process avatar:', error);
            resolve(false);
          }
        };

        reader.onerror = () => {
          console.error('Failed to read file');
          resolve(false);
        };

        reader.readAsDataURL(file);
      });
    },
    [updateUser]
  );

  // changeOverlayIcon garante o uso da imagem existente
  const changeOverlayIcon = useCallback(
    async (icon: OverlayIcon): Promise<boolean> => {
      // Se não tiver imagem carregada na memória, tenta buscar do banco antes de desistir
      let currentImageData = avatarData?.imageData;

      if (!currentImageData) {
        const saved = await getAvatar();
        if (saved?.imageData) {
          currentImageData = saved.imageData;
        }
      }

      // Cenário A: Sem foto de perfil (apenas ícone)
      if (!currentImageData) {
        const newAvatarData: StoredAvatar = {
          id: 'user-avatar',
          imageData: '',
          overlayIcon: icon,
          updatedAt: new Date().toISOString()
        };

        await saveAvatar(newAvatarData);
        setAvatarData(newAvatarData);

        updateUser({ avatarIcon: icon });
        return true;
      }

      // Cenário B: Com foto de perfil (recria a fusão)
      try {
        const compositeImage = await createCompositeAvatar(currentImageData, icon);

        const newAvatarData: StoredAvatar = {
          id: 'user-avatar',
          imageData: currentImageData, // mantém a foto antiga
          overlayIcon: icon, // novo ícone
          compositeImage,
          updatedAt: new Date().toISOString()
        };

        await saveAvatar(newAvatarData);
        setAvatarData(newAvatarData);

        updateUser({
          avatarImage: compositeImage,
          avatarIcon: icon
        });

        return true;
      } catch (error) {
        console.error('Failed to update overlay:', error);
        return false;
      }
    },
    [avatarData, updateUser]
  );

  const clearAvatar = useCallback(async () => {
    const newAvatarData: StoredAvatar = {
      id: 'user-avatar',
      imageData: '',
      overlayIcon: 'star',
      updatedAt: new Date().toISOString()
    };

    await saveAvatar(newAvatarData);
    setAvatarData(newAvatarData);

    updateUser({
      avatarImage: '',
      avatarIcon: 'star'
    });
  }, [updateUser]);

  return {
    avatarData,
    isLoading,
    uploadAvatar,
    changeOverlayIcon,
    clearAvatar,
    currentIcon: avatarData?.overlayIcon || 'star',
    hasCustomAvatar: !!avatarData?.imageData
  };
}

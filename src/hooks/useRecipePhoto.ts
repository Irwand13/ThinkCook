import { useCallback, useEffect, useState } from 'react';
import { getRecipePhotoUri } from '../services/recipePhotoService';

// Foto yang tampil: foto custom bila ada, kalau tidak foto bawaan dari API.
export function useRecipePhoto(recipeId: number, fallbackUri: string) {
  const [customUri, setCustomUri] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const saved = await getRecipePhotoUri(recipeId);
    setCustomUri(saved);
  }, [recipeId]);

  useEffect(() => {
    let aktif = true;
    void (async () => {
      const saved = await getRecipePhotoUri(recipeId);
      if (aktif) {
        setCustomUri(saved);
      }
    })();
    return () => {
      aktif = false;
    };
  }, [recipeId]);

  return {
    photoUri: customUri ?? fallbackUri,
    hasCustomPhoto: customUri !== null,
    refresh,
  };
}

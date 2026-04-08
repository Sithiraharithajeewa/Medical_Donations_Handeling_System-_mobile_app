import { useAppFonts } from './useAppFonts';

export function useAppBootstrap() {
  const fontsLoaded = useAppFonts();

  return {
    appReady: fontsLoaded,
  };
}

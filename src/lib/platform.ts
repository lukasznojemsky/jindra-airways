import { Platform, useWindowDimensions } from 'react-native';

export const isWeb = Platform.OS === 'web';

/** Od této šířky okna se ukazuje postranní menu a dva sloupce. */
export const WIDE = 900;

/** Velká obrazovka (počítač). Na telefonu je vždy false, vzhled mobilní aplikace se nemění. */
export function useWide(): boolean {
  const { width } = useWindowDimensions();
  return isWeb && width >= WIDE;
}

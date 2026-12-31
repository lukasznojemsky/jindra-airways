import { router } from 'expo-router';

/** Zpět. Když je obrazovka otevřená rovnou (v prohlížeči přes adresu nebo po obnovení), jde se na palubní desku. */
export const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

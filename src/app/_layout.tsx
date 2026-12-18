import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StoreProvider } from '@/state/store';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="pomoc" options={{ presentation: 'modal' }} />
          <Stack.Screen name="vernost" />
          <Stack.Screen name="doklady" />
          <Stack.Screen name="posta" />
        </Stack>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

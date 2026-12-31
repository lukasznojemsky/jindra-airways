import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '@/components/dialog';
import { LoginScreen } from '@/components/login';
import { NotificationSync } from '@/components/notification-sync';
import { Sidebar } from '@/components/sidebar';
import { useWide } from '@/lib/platform';
import { StoreProvider, useStore } from '@/state/store';
import { colors } from '@/theme';

function Gate() {
  const { live, session, authReady } = useStore();
  const wide = useWide();
  if (!authReady) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.navy, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }
  if (live && !session) return <LoginScreen />;
  return (
    <View style={{ flex: 1, flexDirection: 'row' }}>
    <NotificationSync />
    {wide ? <Sidebar /> : null}
    <View style={{ flex: 1, minWidth: 0 }}>
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', animationDuration: 280 }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pomoc" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      <Stack.Screen name="vernost" />
      <Stack.Screen name="doklady" />
      <Stack.Screen name="posta" />
      <Stack.Screen name="nova-cesta" />
      <Stack.Screen name="nova-polozka" />
      <Stack.Screen name="leky" />
      <Stack.Screen name="kontakty" />
      <Stack.Screen name="upozorneni" />
      <Stack.Screen name="rezervace" />
    </Stack>
    </View>
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Gate />
        <DialogHost />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

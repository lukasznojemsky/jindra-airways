import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LoginScreen } from '@/components/login';
import { StoreProvider, useStore } from '@/state/store';
import { colors } from '@/theme';

function Gate() {
  const { live, session, authReady } = useStore();
  if (!authReady) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.navy, justifyContent: 'center' }}>
        <ActivityIndicator color={colors.gold} />
      </View>
    );
  }
  if (live && !session) return <LoginScreen />;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="pomoc" options={{ presentation: 'modal' }} />
      <Stack.Screen name="vernost" />
      <Stack.Screen name="doklady" />
      <Stack.Screen name="posta" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <Gate />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

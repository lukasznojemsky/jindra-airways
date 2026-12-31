import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconCheck, IconDeck, IconGlobe, IconMore, IconTrips } from '@/components/icons';
import { isWeb, useWide } from '@/lib/platform';
import { colors } from '@/theme';

export default function TabsLayout() {
  const wide = useWide();
  return (
    <View style={{ flex: 1 }}>
      <Tabs
        screenOptions={{
          headerShown: false,
          animation: 'shift',
          tabBarActiveTintColor: colors.navy,
          tabBarInactiveTintColor: '#6B7A90',
          tabBarLabelStyle: { fontSize: 11, fontWeight: '700' },
          // Na počítači je místo spodní lišty postranní menu.
          tabBarStyle: wide ? { display: 'none' } : { backgroundColor: '#fff', borderTopColor: '#D5DDE8', ...(isWeb ? { height: 62, paddingBottom: 6 } : null) },
        }}>
        <Tabs.Screen name="index" options={{ title: 'Deska', tabBarIcon: ({ color }) => <IconDeck color={String(color)} /> }} />
        <Tabs.Screen name="cesty" options={{ title: 'Cesty', tabBarIcon: ({ color }) => <IconTrips color={String(color)} /> }} />
        <Tabs.Screen name="checklist" options={{ title: 'Checklist', tabBarIcon: ({ color }) => <IconCheck color={String(color)} /> }} />
        <Tabs.Screen name="destinace" options={{ title: 'Destinace', tabBarIcon: ({ color }) => <IconGlobe color={String(color)} /> }} />
        <Tabs.Screen name="vice" options={{ title: 'Více', tabBarIcon: ({ color }) => <IconMore color={String(color)} /> }} />
      </Tabs>
      {/* Tlačítko Pomoc je vidět vždy (na počítači je v postranním menu) */}
      {wide ? null : <Pressable
        onPress={() => router.push('/pomoc')}
        accessibilityRole="button"
        accessibilityLabel="Pomoc"
        style={styles.help}>
        <Text style={styles.helpText}>POMOC</Text>
      </Pressable>}
    </View>
  );
}

const styles = StyleSheet.create({
  help: {
    position: 'absolute',
    right: 16,
    bottom: 100,
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.red,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  helpText: { color: '#fff', fontWeight: '800', fontSize: 13 },
});

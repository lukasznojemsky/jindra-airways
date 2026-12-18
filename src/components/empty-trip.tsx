import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card, styles as ui } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

// Zobrazí se, když zatím není žádná nadcházející cesta.
export function EmptyTrip() {
  const { loading, createSampleTrip, trips } = useStore();
  if (loading) {
    return (
      <View style={{ padding: 32 }}>
        <ActivityIndicator color={colors.navy} />
      </View>
    );
  }
  return (
    <Card style={{ gap: 10 }}>
      <Text style={ui.strong}>Žádná nadcházející cesta</Text>
      <Text style={ui.muted}>Vyfoťte rezervaci od cestovky a cesta se založí sama, nebo ji naplánujte ručně. Checklist se připraví podle typu dovolené a země.</Text>
      <Button title="📷 Přečíst rezervaci z fotky nebo PDF" onPress={() => router.push('/rezervace')} />
      <Button title="+ Naplánovat novou cestu ručně" variant="light" onPress={() => router.push('/nova-cesta')} />
      {trips.length === 0 ? <Button title="Vyzkoušet na ukázkové cestě do Thajska" variant="light" onPress={createSampleTrip} /> : null}
    </Card>
  );
}

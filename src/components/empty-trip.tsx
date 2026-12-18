import { ActivityIndicator, Text, View } from 'react-native';
import { Button, Card, styles as ui } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

// Zobrazí se, když v databázi zatím není žádná nadcházející cesta.
export function EmptyTrip() {
  const { loading, createSampleTrip } = useStore();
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
      <Text style={ui.muted}>
        Cesty se brzy budou zakládat samy z přeposlaných rezervací. Na vyzkoušení můžete založit ukázkovou cestu do Thajska.
      </Text>
      <Button title="Založit ukázkovou cestu" onPress={createSampleTrip} />
    </Card>
  );
}

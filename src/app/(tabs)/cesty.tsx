import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const dayLabel = (iso: string) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' });

export default function TripScreen() {
  const { trip } = useStore();
  const days = [...new Set(trip.schedule.map((s) => s.day))];

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader kicker="Harmonogram cesty" title={trip.name} subtitle="12.–26. 2. 2027 · 14 nocí" />
      <View style={ui.body}>
        {days.map((day) => (
          <View key={day} style={{ gap: 12 }}>
            <Label>{dayLabel(day)}</Label>
            {trip.schedule
              .filter((s) => s.day === day)
              .map((item) =>
                item.needsReview ? (
                  <Card key={item.id} style={{ backgroundColor: colors.amberSoft, gap: 8 }}>
                    <Label color={colors.amberDark}>Ke kontrole</Label>
                    <Text style={ui.strong}>{item.time} · {item.title}</Text>
                    <Text style={ui.muted}>{item.detail}</Text>
                    <Button title="Potvrdit" />
                  </Card>
                ) : (
                  <Card key={item.id} style={{ flexDirection: 'row', gap: 12 }}>
                    <Text style={[ui.strong, { width: 48 }]}>{item.time}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={ui.strong}>{item.title}</Text>
                      <Text style={ui.muted}>{item.detail}</Text>
                    </View>
                  </Card>
                ),
              )}
          </View>
        ))}
        <Button title="+ Přidat položku ručně" variant="outline" />
        <Text style={[ui.muted, { textAlign: 'center' }]}>
          Rezervace přeposílejte na adresu Jindra Airways. Harmonogram se doplní sám.
        </Text>
      </View>
    </ScrollView>
  );
}

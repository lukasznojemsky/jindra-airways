import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { EARTH_CIRCUMFERENCE_KM, MOON_DISTANCE_KM, loyaltyFor } from '@/lib/geo';
import { sampleHistoryKm } from '@/state/data';
import { colors } from '@/theme';

export default function LoyaltyScreen() {
  const km = sampleHistoryKm;
  const l = loyaltyFor(km);
  const laps = Math.floor(km / EARTH_CIRCUMFERENCE_KM);
  const moon = Math.round((km / MOON_DISTANCE_KM) * 100);

  const badges = [
    { title: `Obletěli Zemi ${laps}×`, earned: laps >= 1 },
    { title: `Cesta k Měsíci ${Math.min(moon, 100)} %`, earned: moon >= 100 },
    { title: 'Přes rovník', earned: true },
    { title: '50 zemí', earned: true },
    { title: 'Všechny kontinenty', earned: false },
    { title: 'Tajný odznak', earned: false },
  ];

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader
        kicker="Věrnostní program Jindra Airways"
        title={l.level.name}
        subtitle={`${km.toLocaleString('cs-CZ')} km nalétáno spolu`}
        background={colors.navy2}
        onBack={() => router.back()}
      />
      <View style={ui.body}>
        {l.next ? (
          <Card>
            <Label>Další úroveň: {l.next.name}</Label>
            <View style={s.track}><View style={[s.fill, { width: `${Math.round(l.progress * 100)}%` }]} /></View>
            <Text style={ui.muted}>Zbývá {l.kmToNext.toLocaleString('cs-CZ')} km</Text>
          </Card>
        ) : null}
        <Label>Odznaky</Label>
        <View style={s.badges}>
          {badges.map((b) => (
            <Card key={b.title} style={s.badge}>
              <View style={[s.medal, { backgroundColor: b.earned ? colors.gold : colors.line }]}>
                <Text style={{ fontWeight: '800', color: b.earned ? colors.navy : colors.muted }}>{b.earned ? '★' : '?'}</Text>
              </View>
              <Text style={[s.badgeText, !b.earned && { color: colors.muted }]}>{b.title}</Text>
            </Card>
          ))}
        </View>
        <Button title="+ Přidat let z historie (odkud, kam)" />
        <Text style={[ui.muted, { textAlign: 'center' }]}>Kilometry se dopočítají samy vzdušnou čarou.</Text>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  track: { height: 8, backgroundColor: colors.line, borderRadius: 4, marginVertical: 8 },
  fill: { height: 8, backgroundColor: colors.gold, borderRadius: 4 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  medal: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '700', marginTop: 6, textAlign: 'center', color: colors.text },
});

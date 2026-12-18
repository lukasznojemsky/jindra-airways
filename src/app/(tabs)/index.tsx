import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogoMark } from '@/components/icons';
import { EmptyTrip } from '@/components/empty-trip';
import { Card, Label, styles as ui } from '@/components/ui';
import { dateRange } from '@/lib/format';
import { daysUntil, documentStatus } from '@/lib/documents';
import { airports, loyaltyFor } from '@/lib/geo';
import { countryInfo, sampleHistoryKm } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function DeckScreen() {
  const insets = useSafeAreaInsets();
  const { trip, checklist, documents } = useStore();
  const today = new Date();
  const days = trip ? daysUntil(trip.startDate, today) : null;
  const country = countryInfo.TH;
  const done = checklist.filter((i) => i.done).length;
  const loyalty = loyaltyFor(sampleHistoryKm);
  const problem = documents.find(
    (d) => documentStatus(d.validUntil, today, trip?.endDate, d.kind === 'Pas' ? country.passportMonthsAfterReturn : 0) !== 'ok',
  );
  const pragueTime = today.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Prague' });
  const localTime = today.toLocaleTimeString('cs-CZ', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Bangkok' });

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingBottom: 120 }}>
      <View style={[s.hero, { paddingTop: insets.top + 20 }]}>
        <View style={s.brand}>
          <LogoMark size={32} />
          <Text style={s.brandText}>JINDRA AIRWAYS</Text>
        </View>
        <Text style={s.welcome}>Vítejte na palubě, Jirko a Draho!</Text>
        <Text style={s.countdown}>{days === null ? 'Kam poletíme příště?' : days > 0 ? `Do odletu zbývá ${days} dní` : 'Šťastnou cestu!'}</Text>
      </View>

      <View style={s.content}>
        {trip ? (
        <Pressable onPress={() => router.push('/cesty')} accessibilityRole="button">
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View style={s.passTop}>
              <View>
                <Label>Odkud</Label>
                <Text style={s.code}>{trip.from}</Text>
                <Text style={ui.muted}>{airports[trip.from]?.city ?? ''}</Text>
              </View>
              <Text style={s.arrow}>→</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Label>Kam</Label>
                <Text style={s.code}>{trip.to}</Text>
                <Text style={ui.muted}>{airports[trip.to]?.city ?? ''}</Text>
              </View>
            </View>
            <View style={s.passBottom}>
              <View style={{ flex: 1 }}>
                <Label>Cesta</Label>
                <Text style={ui.strong}>{trip.name}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Label>Termín</Label>
                <Text style={ui.strong}>{dateRange(trip.startDate, trip.endDate)}</Text>
              </View>
            </View>
          </Card>
        </Pressable>
        ) : (
          <EmptyTrip />
        )}

        {trip ? (
        <Card style={s.inline}>
          <View style={[s.iconBox, { backgroundColor: colors.amberSoft }]}><Text style={{ fontSize: 18, fontWeight: '800', color: colors.amberDark }}>!</Text></View>
          <View style={{ flex: 1 }}>
            <Label>Další krok</Label>
            <Text style={ui.strong}>Online check-in se otevře 11. 2. v 14:25</Text>
          </View>
        </Card>
        ) : null}

        {problem ? (
          <Pressable onPress={() => router.push('/doklady')} accessibilityRole="button">
            <Card style={[s.inline, { backgroundColor: colors.redSoft }]}>
              <View style={{ flex: 1 }}>
                <Label color={colors.redDark}>Doklady</Label>
                <Text style={ui.strong}>
                  {problem.kind} ({problem.owner}) platí do {new Date(problem.validUntil).toLocaleDateString('cs-CZ')}. {country.entryRequirement}
                </Text>
              </View>
            </Card>
          </Pressable>
        ) : null}

        <View style={s.grid}>
          <Pressable style={{ flex: 1 }} onPress={() => router.push('/checklist')} accessibilityRole="button">
            <Card>
              <Label>Checklist</Label>
              <Text style={[ui.big, { marginTop: 6 }]}>{done} / {checklist.length}</Text>
              <View style={s.track}><View style={[s.fill, { width: `${(done / checklist.length) * 100}%` }]} /></View>
            </Card>
          </Pressable>
          <Card style={{ flex: 1 }}>
            <Label>Čas</Label>
            <Text style={[ui.strong, { marginTop: 6 }]}>Praha {pragueTime}</Text>
            <Text style={ui.strong}>Bangkok {localTime}</Text>
          </Card>
        </View>

        <Pressable onPress={() => router.push('/vernost')} accessibilityRole="button" style={s.loyalty}>
          <View>
            <Label color={colors.gold}>Věrnostní program</Label>
            <Text style={s.loyaltyLevel}>{loyalty.level.name}</Text>
            <Text style={{ color: colors.onNavyMuted, fontSize: 13 }}>
              {sampleHistoryKm.toLocaleString('cs-CZ')} km nalétáno spolu
            </Text>
          </View>
          <Text style={{ color: colors.gold, fontSize: 22 }}>›</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: colors.navy, paddingHorizontal: 20, paddingBottom: 72 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandText: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  welcome: { color: colors.onNavyMuted, fontSize: 15, marginTop: 24 },
  countdown: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  content: { paddingHorizontal: 16, marginTop: -52, gap: 12 },
  passTop: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  passBottom: { borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: '#D5DDE8', padding: 16, flexDirection: 'row', gap: 12 },
  code: { fontSize: 34, fontWeight: '800', color: colors.text },
  arrow: { fontSize: 28, color: colors.gold, fontWeight: '700' },
  inline: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconBox: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  grid: { flexDirection: 'row', gap: 12 },
  track: { height: 6, backgroundColor: colors.line, borderRadius: 3, marginTop: 8 },
  fill: { height: 6, backgroundColor: colors.green, borderRadius: 3 },
  loyalty: { backgroundColor: colors.navy2, borderRadius: 16, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  loyaltyLevel: { color: '#fff', fontSize: 20, fontWeight: '800', marginTop: 4 },
});

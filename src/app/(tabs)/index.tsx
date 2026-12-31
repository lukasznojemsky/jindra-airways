import { router } from 'expo-router';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BoardingPass } from '@/components/boarding-pass';
import { showDialog } from '@/components/dialog';
import { LogoMark } from '@/components/icons';
import { Columns } from '@/components/layout';
import { PhotoHero } from '@/components/photo-hero';
import { TripProgress } from '@/components/trip-progress';
import { tripDay } from '@/lib/countdown';
import { currentStop, stopsFor } from '@/lib/stops';
import { isWeb, useWide } from '@/lib/platform';
import { usePlacePhoto, useWeather } from '@/lib/use-online';
import { EmptyTrip } from '@/components/empty-trip';
import { Card, CONTENT_WIDTH, Label, styles as ui } from '@/components/ui';
import { dateRange } from '@/lib/format';
import { daysUntil, documentStatus } from '@/lib/documents';
import { loyaltyFor } from '@/lib/geo';
import { guideFor } from '@/lib/guide';
import { historyStats } from '@/lib/history';
import { countryName, getAirport } from '@/lib/places';
import { nextStep } from '@/lib/reminders';
import { czDate, isoDay, timeIn } from '@/lib/time';
import type { Trip } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function DeckScreen() {
  const insets = useSafeAreaInsets();
  const { trip, checklist, documents, flights, error } = useStore();
  const wide = useWide();
  const today = new Date();
  const days = trip ? daysUntil(trip.startDate, today) : null;
  const guide = guideFor(trip?.countryCode);
  const done = checklist.filter((i) => i.done).length;
  const totalKm = historyStats(flights).totalKm;
  const loyalty = loyaltyFor(totalKm);
  const problem = documents.find(
    (d) => documentStatus(d.validUntil, today, trip?.endDate, d.kind === 'Pas' ? (guide.passportMonths ?? 0) : 0) !== 'ok',
  );
  const dest = getAirport(trip?.to);
  const flightsOfTrip = (trip?.schedule ?? []).filter((s) => s.kind === 'flight').map((s) => ({ id: s.id, title: s.title, startsAt: s.startsAt, tz: s.tz, checkinOpensAt: s.checkinOpensAt }));
  const step = nextStep(flightsOfTrip, today);
  const onTrip = !!trip && isoDay(today) >= trip.startDate && isoDay(today) <= trip.endDate;
  const stop = trip
    ? currentStop(stopsFor(trip.schedule.map((i) => ({ id: i.id, kind: i.kind, title: i.title, startsAt: i.startsAt, to: i.to })), trip), today)
    : null;
  const stopAirport = getAirport(stop?.airport) ?? dest;
  const place = stop?.key === 'dest' ? dest?.city : stop?.label.split(',')[0];
  const photo = usePlacePhoto(place, stopAirport?.city, trip ? countryName(trip.countryCode) : undefined);
  const weather = useWeather(stopAirport?.lat, stopAirport?.lon);
  const nextFlight = (trip?.schedule ?? [])
    .filter((i) => i.kind === 'flight' && Date.parse(i.startsAt) > today.getTime())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))[0];
  const progress = trip ? tripDay(trip.startDate, trip.endDate, isoDay(today)) : null;

  return (
    <ScrollView style={ui.screen} contentContainerStyle={{ paddingBottom: 120 }}>
      <PhotoHero photo={photo} style={[s.hero, { paddingTop: insets.top + 20 }, photo ? { minHeight: 300 + insets.top } : null]}>
        {wide ? null : <View style={s.brand}>
          <LogoMark size={32} />
          <Text style={s.brandText}>JINDRA AIRWAYS</Text>
        </View>}
        <View style={{ flex: 1 }} />
        <View style={s.heroInner}>
        {place ? (
          <Animated.Text entering={FadeIn.duration(600)} key={place} style={s.place}>
            {place}
            {weather ? `  ·  ${weather.now.temp} °C` : ''}
            {stopAirport && stopAirport.tz !== 'Europe/Prague' ? `  ·  ${timeIn(today, stopAirport.tz)}` : ''}
          </Animated.Text>
        ) : null}
        <Text style={s.welcome}>Vítejte na palubě, Jirko a Draho!</Text>
        <Animated.Text entering={FadeInDown.duration(500).delay(150)} style={s.countdown}>
          {days === null ? 'Kam poletíme příště?' : days > 4 ? `Do odletu zbývá ${days} dní` : days > 1 ? `Do odletu zbývají ${days} dny` : days === 1 ? 'Zítra se letí!' : days === 0 ? 'Dnes se letí!' : onTrip ? 'Užívejte si dovolenou!' : 'Vítejte doma!'}
        </Animated.Text>
        </View>
      </PhotoHero>

      <View style={s.content}>
        <Columns
          left={
            <>
        {trip && nextFlight ? (
          <BoardingPass flight={nextFlight} now={today} />
        ) : trip ? (
        <Pressable onPress={() => router.push('/cesty')} accessibilityRole="button">
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <View style={s.passTop}>
              <View>
                <Label>Odkud</Label>
                <Text style={s.code}>{trip.from}</Text>
                <Text style={ui.muted}>{getAirport(trip.from)?.city ?? ''}</Text>
              </View>
              <Text style={s.arrow}>→</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Label>Kam</Label>
                <Text style={s.code}>{trip.to}</Text>
                <Text style={ui.muted}>{getAirport(trip.to)?.city ?? ''}</Text>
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

        {error ? (
          <Card style={{ backgroundColor: colors.redSoft }}>
            <Text style={ui.strong}>{error}</Text>
          </Card>
        ) : null}

        {progress ? <TripProgress day={progress.day} total={progress.total} place={place} /> : null}

        {wide && trip ? <UpcomingCard trip={trip} now={today} /> : null}
            </>
          }
          right={
            <>
        {onTrip ? <LandedButton city={place ?? dest?.city} /> : null}

        {step ? (
          <Card style={s.inline}>
            <View style={[s.iconBox, { backgroundColor: colors.amberSoft }]}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: colors.amberDark }}>!</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Label>Další krok</Label>
              <Text style={ui.strong}>{step.text}</Text>
            </View>
          </Card>
        ) : trip && trip.schedule.length === 0 ? (
          <Pressable onPress={() => router.push({ pathname: '/nova-polozka', params: { tripId: trip.id } })} accessibilityRole="button">
            <Card style={s.inline}>
              <View style={{ flex: 1 }}>
                <Label>Další krok</Label>
                <Text style={ui.strong}>Doplňte lety do harmonogramu, ať chodí upozornění.</Text>
              </View>
            </Card>
          </Pressable>
        ) : null}

        {problem ? (
          <Pressable onPress={() => router.push('/doklady')} accessibilityRole="button">
            <Card style={[s.inline, { backgroundColor: colors.redSoft }]}>
              <View style={{ flex: 1 }}>
                <Label color={colors.redDark}>Doklady</Label>
                <Text style={ui.strong}>
                  {problem.kind} ({problem.owner}) platí do {czDate(problem.validUntil)}. {trip ? guide.entry : ''}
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
              <View style={s.track}><View style={[s.fill, { width: `${checklist.length ? (done / checklist.length) * 100 : 0}%` }]} /></View>
            </Card>
          </Pressable>
          <Card style={{ flex: 1 }}>
            <Label>Čas</Label>
            <Text style={[ui.strong, { marginTop: 6 }]}>Praha {timeIn(today, 'Europe/Prague')}</Text>
            {dest && dest.tz !== 'Europe/Prague' ? (
              <Text style={ui.strong}>
                {dest.city} {timeIn(today, dest.tz)}
              </Text>
            ) : null}
          </Card>
        </View>

        <Pressable onPress={() => router.push('/vernost')} accessibilityRole="button" style={s.loyalty}>
          <View>
            <Label color={colors.gold}>Věrnostní program</Label>
            <Text style={s.loyaltyLevel}>{loyalty.level.name}</Text>
            <Text style={{ color: colors.onNavyMuted, fontSize: 13 }}>
              {totalKm.toLocaleString('cs-CZ')} km nalétáno spolu
            </Text>
          </View>
          <Text style={{ color: colors.gold, fontSize: 22 }}>›</Text>
        </Pressable>
            </>
          }
        />
      </View>
    </ScrollView>
  );
}

// Nejbližší program cesty. Jen na počítači, kde je vedle vstupenky místo.
function UpcomingCard({ trip, now }: { trip: Trip; now: Date }) {
  const items = trip.schedule
    .filter((i) => Date.parse(i.startsAt) > now.getTime())
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .slice(0, 5);
  if (!items.length) return null;
  return (
    <Pressable onPress={() => router.push('/cesty')} accessibilityRole="button">
      <Card>
        <Label>Nejbližší program</Label>
        {items.map((i, n) => (
          <View key={i.id} style={[ui.row, n === items.length - 1 && { borderBottomWidth: 0, paddingBottom: 0 }]}>
            <Text style={[ui.muted, { width: 92 }]}>
              {czDate(i.day).replace(/\s?\d{4}$/, '')} {i.time}
            </Text>
            <Text style={[ui.strong, { flex: 1 }]}>{i.title}</Text>
          </View>
        ))}
      </Card>
    </Pressable>
  );
}

// "Přistáli jsme": připravená zpráva pro rodinu do WhatsAppu nebo SMS.
function LandedButton({ city }: { city?: string }) {
  const text = `Přistáli jsme${city ? ` v ${city}` : ''} ✈️ Všechno v pořádku. Jirka a Draha (Jindra Airways)`;
  const sms = () => Linking.openURL(`sms:${Platform.OS === 'ios' ? '&' : '?'}body=${encodeURIComponent(text)}`);
  const whatsapp = () => isWeb ? Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`) : Linking.openURL(`whatsapp://send?text=${encodeURIComponent(text)}`).catch(sms);
  return (
    <Pressable
      onPress={() =>
        showDialog('Přistáli jsme', 'Jak poslat zprávu rodině?', [
          { text: 'WhatsApp', onPress: whatsapp },
          ...(isWeb ? [] : [{ text: 'SMS', onPress: sms }]),
          { text: 'Zrušit', style: 'cancel' },
        ])
      }
      accessibilityRole="button"
      style={s.landed}>
      <Text style={s.landedText}>🛬 Přistáli jsme</Text>
      <Text style={{ color: colors.navy, fontSize: 13 }}>Poslat rodině zprávu, že je vše v pořádku</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  landed: { backgroundColor: colors.gold, borderRadius: 16, padding: 16, alignItems: 'center', gap: 2 },
  landedText: { color: colors.navy, fontSize: 20, fontWeight: '800' },
  hero: { backgroundColor: colors.navy, paddingHorizontal: 20, paddingBottom: 72 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandText: { color: '#fff', fontSize: 18, fontWeight: '800', letterSpacing: 1 },
  welcome: { color: colors.onNavyMuted, fontSize: 15, marginTop: 24 },
  place: { color: colors.gold, fontSize: 14, fontWeight: '800', letterSpacing: 0.5, marginTop: 24, textShadowColor: 'rgba(0,0,0,0.4)', textShadowRadius: 4 },
  countdown: { color: '#fff', fontSize: 30, fontWeight: '800', marginTop: 4 },
  content: { paddingHorizontal: 16, marginTop: -52, gap: 12, width: '100%', maxWidth: CONTENT_WIDTH, alignSelf: 'center' },
  heroInner: { width: '100%', maxWidth: CONTENT_WIDTH - 40, alignSelf: 'center' },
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

import { router } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeInUp, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { countdownText, flightNumber } from '@/lib/countdown';
import { getAirport } from '@/lib/places';
import { czDate, isoDay, timeIn } from '@/lib/time';
import type { ScheduleItem } from '@/state/data';
import { colors, shadow } from '@/theme';
import { LogoMark } from './icons';
import { tap, usePressScale } from './ui';

// Letadýlko mezi letišti se pomalu pohupuje.
function FloatingPlane() {
  const y = useSharedValue(0);
  useEffect(() => {
    y.value = withRepeat(withSequence(withTiming(-3, { duration: 1400, easing: Easing.inOut(Easing.sin) }), withTiming(3, { duration: 1400, easing: Easing.inOut(Easing.sin) })), -1, true);
  }, [y]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  return <Animated.Text style={[{ fontSize: 22, color: colors.gold }, style]}>✈</Animated.Text>;
}

// Příští let jako palubní vstupenka s odpočtem.
export function BoardingPass({ flight, now }: { flight: ScheduleItem; now: Date }) {
  const from = getAirport(flight.from);
  const to = getAirport(flight.to);
  const when = new Date(flight.startsAt);
  const tz = from?.tz ?? flight.tz;
  const number = flightNumber(flight.title);
  const left = countdownText(flight.startsAt, now);
  const press = usePressScale(0.98);
  const local = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(when);
  return (
    <Pressable
      onPress={() => {
        tap();
        router.push('/cesty');
      }}
      onPressIn={press.onPressIn}
      onPressOut={press.onPressOut}
      accessibilityRole="button"
      accessibilityLabel={`Příští let ${flight.from} ${flight.to} ${left ?? ''}`}>
      <Animated.View entering={FadeInUp.duration(500).delay(120).springify().damping(16)} style={[s.pass, press.style]}>
        <View style={s.head}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <LogoMark size={22} />
            <Text style={s.headText}>PALUBNÍ VSTUPENKA</Text>
          </View>
          {left ? <Text style={s.left}>{left}</Text> : null}
        </View>
        <View style={s.route}>
          <View>
            <Text style={s.code}>{flight.from ?? '—'}</Text>
            <Text style={s.city}>{from?.city ?? ''}</Text>
          </View>
          <View style={s.plane}>
            <View style={s.dash} />
            <FloatingPlane />
            <View style={s.dash} />
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={s.code}>{flight.to ?? '—'}</Text>
            <Text style={s.city}>{to?.city ?? ''}</Text>
          </View>
        </View>
        <View style={s.tear}>
          <View style={[s.notch, { left: -12 }]} />
          <View style={s.tearLine} />
          <View style={[s.notch, { right: -12 }]} />
        </View>
        <View style={s.fields}>
          <Field label="Datum" value={czDate(local || isoDay(when))} />
          <Field label="Odlet" value={timeIn(when, tz)} />
          {number ? <Field label="Let" value={number} /> : null}
          {flight.bookingRef ? <Field label="Rezervace" value={flight.bookingRef} /> : null}
        </View>
        <View style={s.barcode} accessible={false}>
          {Array.from({ length: 42 }, (_, i) => (
            <View key={i} style={{ width: (i * 7) % 3 === 0 ? 3 : 1.5, height: 28, backgroundColor: colors.navy, opacity: 0.85 }} />
          ))}
        </View>
      </Animated.View>
    </Pressable>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ minWidth: 70 }}>
      <Text style={s.label}>{label}</Text>
      <Text style={s.value}>{value}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  pass: { backgroundColor: '#fff', borderRadius: 18, ...shadow, shadowOpacity: 0.18, shadowRadius: 10, elevation: 4 },
  head: { backgroundColor: colors.navy, borderTopLeftRadius: 18, borderTopRightRadius: 18, paddingHorizontal: 16, paddingVertical: 10, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headText: { color: '#fff', fontWeight: '800', letterSpacing: 1.5, fontSize: 12 },
  left: { color: colors.gold, fontWeight: '800', fontSize: 15 },
  route: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, paddingBottom: 10 },
  code: { fontSize: 38, fontWeight: '900', color: colors.text, letterSpacing: 1 },
  city: { color: colors.muted, fontSize: 13 },
  plane: { flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: 10, gap: 6 },
  dash: { flex: 1, borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: colors.lineStrong },
  tear: { height: 24, justifyContent: 'center' },
  tearLine: { marginHorizontal: 16, borderTopWidth: 2, borderStyle: 'dashed', borderTopColor: '#D5DDE8' },
  notch: { position: 'absolute', width: 24, height: 24, borderRadius: 12, backgroundColor: colors.bg },
  fields: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, paddingHorizontal: 16 },
  label: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  value: { color: colors.text, fontSize: 17, fontWeight: '800', marginTop: 2 },
  barcode: { flexDirection: 'row', gap: 2, justifyContent: 'center', paddingVertical: 14 },
});

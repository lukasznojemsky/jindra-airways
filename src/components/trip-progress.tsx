import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { colors } from '@/theme';
import { Card, Label } from './ui';

// Pruh cesty: letadýlko ukazuje, kolikátý den dovolené je.
export function TripProgress({ day, total, place }: { day: number; total: number; place?: string }) {
  const pct = total > 1 ? (day - 1) / (total - 1) : 1;
  // Letadýlko po otevření doletí na dnešní den.
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(300, withTiming(pct, { duration: 1100, easing: Easing.out(Easing.cubic) }));
  }, [p, pct]);
  const fillStyle = useAnimatedStyle(() => ({ width: `${p.value * 100}%` }));
  const planeStyle = useAnimatedStyle(() => ({ left: `${p.value * 100}%` }));
  return (
    <Card style={{ gap: 8 }} delay={80}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Label>Na cestě{place ? ` · ${place}` : ''}</Label>
        <Text style={{ color: colors.text, fontWeight: '800' }}>
          Den {day} z {total}
        </Text>
      </View>
      <View style={s.track}>
        <Animated.View style={[s.fill, fillStyle]} />
        <Animated.Text style={[s.plane, planeStyle]}>✈</Animated.Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={s.end}>Odlet</Text>
        <Text style={s.end}>{total - day === 0 ? 'Dnes domů' : `Domů za ${total - day} ${total - day === 1 ? 'den' : total - day <= 4 ? 'dny' : 'dní'}`}</Text>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  track: { height: 8, backgroundColor: colors.line, borderRadius: 4, marginVertical: 8, justifyContent: 'center' },
  fill: { height: 8, backgroundColor: colors.gold, borderRadius: 4 },
  plane: { position: 'absolute', fontSize: 22, color: colors.navy, marginLeft: -11, top: -12 },
  end: { color: colors.muted, fontSize: 12 },
});

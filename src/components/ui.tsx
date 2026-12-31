import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { FadeInDown, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { PlacePhoto } from '@/lib/photo';
import { colors, radius, shadow } from '@/theme';
import { PhotoHero } from './photo-hero';

// Karty jemně najedou zespodu. Kdo má v telefonu omezený pohyb, animaci nevidí (řídí se systémem).
export const enter = (delay = 0) => FadeInDown.duration(380).delay(delay).springify().damping(18);

export function Card({ children, style, delay = 0 }: { children: ReactNode; style?: StyleProp<ViewStyle>; delay?: number }) {
  return (
    <Animated.View entering={enter(delay)} style={[styles.card, style]}>
      {children}
    </Animated.View>
  );
}

// Ťuknutí: prvek se lehce zmáčkne a telefon jemně ťukne.
export function usePressScale(to = 0.97) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return {
    style,
    onPressIn: () => {
      scale.value = withSpring(to, { damping: 20, stiffness: 400 });
    },
    onPressOut: () => {
      scale.value = withSpring(1, { damping: 14, stiffness: 300 });
    },
  };
}

export const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

export function Label({ children, color }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.label, color ? { color } : null]}>{children}</Text>;
}

export function ScreenHeader({
  kicker,
  title,
  subtitle,
  background = colors.navy,
  onBack,
  photo,
}: {
  photo?: PlacePhoto | null;
  kicker?: string;
  title: string;
  subtitle?: string;
  background?: string;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  const body = (
    <View style={styles.headerInner}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" style={styles.back} hitSlop={12}>
          <Text style={styles.backText}>‹ Zpět</Text>
        </Pressable>
      ) : null}
      {kicker ? <Label color={colors.gold}>{kicker}</Label> : null}
      <Text style={styles.headerTitle}>{title}</Text>
      {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
    </View>
  );
  if (photo !== undefined) {
    return (
      <PhotoHero photo={photo} style={[styles.header, { paddingTop: insets.top + 16 }, photo ? { minHeight: 220 + insets.top, justifyContent: 'flex-end' } : null]}>
        {body}
      </PhotoHero>
    );
  }
  return <View style={[styles.header, { backgroundColor: background, paddingTop: insets.top + 16 }]}>{body}</View>;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  style,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'outline' | 'light';
  style?: StyleProp<ViewStyle>;
}) {
  const bg = variant === 'primary' ? colors.navy : variant === 'light' ? colors.card : 'transparent';
  const fg = variant === 'primary' ? '#fff' : colors.navy2;
  const press = usePressScale(0.96);
  return (
    <Animated.View style={[press.style, style]}>
      <Pressable
        onPress={() => {
          if (!onPress) return;
          tap();
          onPress();
        }}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        accessibilityRole="button"
        style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: pressed ? 0.85 : 1 }, variant === 'outline' && styles.buttonOutline]}>
        <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
      </Pressable>
    </Animated.View>
  );
}

/** Nejširší obsah na velké obrazovce, na telefonu se neuplatní. */
export const CONTENT_WIDTH = 1120;

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 16, ...shadow },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: colors.muted },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerInner: { width: '100%', maxWidth: CONTENT_WIDTH - 40, alignSelf: 'center' },
  headerTitle: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 4 },
  headerSubtitle: { color: colors.onNavyMuted, fontSize: 14, marginTop: 2 },
  back: { minHeight: 32, justifyContent: 'center', marginBottom: 4 },
  backText: { color: colors.gold, fontWeight: '700', fontSize: 15 },
  button: { minHeight: 48, borderRadius: radius.button, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonOutline: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lineStrong, backgroundColor: colors.card },
  buttonText: { fontWeight: '700', fontSize: 16 },
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 16, gap: 12, paddingBottom: 120, width: '100%', maxWidth: CONTENT_WIDTH, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  strong: { fontWeight: '700', fontSize: 15, color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  big: { fontSize: 26, fontWeight: '800', color: colors.text },
});

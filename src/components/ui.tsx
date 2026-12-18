import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, shadow } from '@/theme';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Label({ children, color }: { children: ReactNode; color?: string }) {
  return <Text style={[styles.label, color ? { color } : null]}>{children}</Text>;
}

export function ScreenHeader({
  kicker,
  title,
  subtitle,
  background = colors.navy,
  onBack,
}: {
  kicker?: string;
  title: string;
  subtitle?: string;
  background?: string;
  onBack?: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { backgroundColor: background, paddingTop: insets.top + 16 }]}>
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
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, opacity: pressed ? 0.8 : 1 },
        variant === 'outline' && styles.buttonOutline,
        style,
      ]}>
      <Text style={[styles.buttonText, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.card, padding: 16, ...shadow },
  label: { fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', color: colors.muted },
  header: { paddingHorizontal: 20, paddingBottom: 20 },
  headerTitle: { color: '#fff', fontSize: 26, fontWeight: '800', marginTop: 4 },
  headerSubtitle: { color: colors.onNavyMuted, fontSize: 14, marginTop: 2 },
  back: { minHeight: 32, justifyContent: 'center', marginBottom: 4 },
  backText: { color: colors.gold, fontWeight: '700', fontSize: 15 },
  button: { minHeight: 48, borderRadius: radius.button, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' },
  buttonOutline: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lineStrong, backgroundColor: colors.card },
  buttonText: { fontWeight: '700', fontSize: 16 },
  screen: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 16, gap: 12, paddingBottom: 120 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  strong: { fontWeight: '700', fontSize: 15, color: colors.text },
  muted: { fontSize: 13, color: colors.muted },
  big: { fontSize: 26, fontWeight: '800', color: colors.text },
});

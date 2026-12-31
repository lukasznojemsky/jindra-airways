import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { isWeb, useWide } from '@/lib/platform';
import { colors } from '@/theme';

/** Na počítači dva sloupce vedle sebe, na telefonu vše pod sebou. */
export function Columns({ left, right, gap = 12 }: { left: ReactNode; right: ReactNode; gap?: number }) {
  const wide = useWide();
  if (!wide) {
    return (
      <>
        {left}
        {right}
      </>
    );
  }
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 20 }}>
      <View style={{ flex: 1, minWidth: 0, gap }}>{left}</View>
      <View style={{ flex: 1, minWidth: 0, gap }}>{right}</View>
    </View>
  );
}

/** V prohlížeči se maže křížkem. V telefonu se nic neukáže, tam zůstává podržení prstu. */
export function DeleteCross({ what, onPress }: { what: string; onPress: () => void }) {
  if (!isWeb) return null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Smazat: ${what}`} style={({ hovered }: any) => [s.cross, hovered && { backgroundColor: colors.redSoft }]}>
      {({ hovered }: any) => <Text style={{ fontSize: 16, fontWeight: '700', color: hovered ? colors.red : colors.lineStrong }}>✕</Text>}
    </Pressable>
  );
}

/** Nápověda k mazání podle zařízení. */
export const deleteHint = (what: string) => (isWeb ? `${what} smažete křížkem.` : `${what} smažete podržením prstu.`);

const s = StyleSheet.create({
  cross: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});

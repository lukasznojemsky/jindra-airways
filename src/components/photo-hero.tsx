import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Linking, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { PlacePhoto } from '@/lib/photo';
import { colors } from '@/theme';

// Hlavička s fotkou místa. Bez fotky (nebo než se načte) zůstane námořnická modrá z loga.
export function PhotoHero({ photo, children, style }: { photo: PlacePhoto | null; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ backgroundColor: colors.navy, overflow: 'hidden' }, style]}>
      {photo ? (
        <>
          <Image source={{ uri: photo.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={400} accessibilityIgnoresInvertColors />
          <LinearGradient
            colors={['rgba(11,37,69,0.55)', 'rgba(11,37,69,0.15)', 'rgba(11,37,69,0.92)']}
            locations={[0, 0.4, 1]}
            style={StyleSheet.absoluteFill}
          />
        </>
      ) : null}
      {children}
      {photo ? (
        <Pressable onPress={() => photo.page && Linking.openURL(photo.page)} style={s.credit} accessibilityRole="link" hitSlop={8}>
          <Text style={s.creditText} numberOfLines={1}>
            {photo.credit}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  credit: { position: 'absolute', right: 8, top: 4, maxWidth: '70%' },
  creditText: { color: 'rgba(255,255,255,0.7)', fontSize: 10 },
});

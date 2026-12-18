import * as Speech from 'expo-speech';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, styles as ui } from '@/components/ui';
import { guideFor } from '@/lib/guide';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const { trip } = useStore();
  const g = guideFor(trip?.countryCode);
  const c = { speechLang: g.language.speech, phrases: g.language.phrases };
  const ambulance = g.emergency.find((e) => e.label === 'Záchranka') ?? g.emergency[0];

  const play = (text: string) => {
    Speech.stop();
    Speech.speak(text, { language: c.speechLang, rate: 0.85 });
  };

  return (
    <View style={ui.screen}>
      <View style={[s.header, { paddingTop: insets.top + 16 }]}>
        <View style={s.titleRow}>
          <Text style={s.title}>Pomoc</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="button" style={s.close}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Zavřít</Text>
          </Pressable>
        </View>
        {ambulance ? (
          <Pressable onPress={() => Linking.openURL(`tel:${ambulance.number}`)} accessibilityRole="button" style={s.call}>
            <Text style={s.callText}>Volat {ambulance.label === 'Záchranka' ? 'záchranku' : 'tísňovou linku'} {ambulance.number}</Text>
          </Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={ui.body}>
        <Text style={ui.muted}>Ťukněte na Přehrát a ukažte telefon. Fráze jsou v jazyce cíle cesty ({g.language.name}).</Text>
        {c.phrases.map((p) => (
          <Card key={p.cs} style={s.phrase}>
            <View style={{ flex: 1 }}>
              <Text style={s.cs}>{p.cs}</Text>
              <Text style={s.local}>{p.local}</Text>
            </View>
            <Button title="Přehrát" onPress={() => play(p.local)} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: colors.red, paddingHorizontal: 20, paddingBottom: 20 },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  close: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center' },
  call: { marginTop: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  callText: { color: colors.redDark, fontWeight: '800', fontSize: 18 },
  phrase: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cs: { fontWeight: '800', fontSize: 18, color: colors.text },
  local: { fontSize: 22, marginTop: 4, color: colors.text },
});

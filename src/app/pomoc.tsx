import { setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, CONTENT_WIDTH, styles as ui } from '@/components/ui';
import { guideFor } from '@/lib/guide';
import { isWeb } from '@/lib/platform';
import { goBack } from '@/lib/nav';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const { trip } = useStore();
  const g = guideFor(trip?.countryCode);
  const c = { speechLang: g.language.speech, phrases: g.language.phrases };
  const ambulance = g.emergency.find((e) => e.label === 'Záchranka') ?? g.emergency[0];

  const [playing, setPlaying] = useState<string | null>(null);
  const [noVoice, setNoVoice] = useState(false);

  useEffect(() => {
    // iPhone jinak řeč ztlumí, když je zapnutý přepínač ticha.
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers' }).catch(() => {});
    const prefix = c.speechLang.split('-')[0].toLowerCase();
    Speech.getAvailableVoicesAsync()
      .then((voices) => setNoVoice(voices.length > 0 && !voices.some((v) => v.language.toLowerCase().replace('_', '-').startsWith(prefix))))
      .catch(() => {});
    return () => {
      Speech.stop();
    };
  }, [c.speechLang]);

  const play = (text: string) => {
    Speech.stop();
    setPlaying(text);
    const done = () => setPlaying((p) => (p === text ? null : p));
    Speech.speak(text, { language: c.speechLang, rate: 0.85, volume: 1, onDone: done, onStopped: done, onError: done });
  };

  return (
    <View style={ui.screen}>
      <View style={[s.header, { paddingTop: insets.top + 16 }]}>
        <View style={s.inner}>
        <View style={s.titleRow}>
          <Text style={s.title}>Pomoc</Text>
          <Pressable onPress={goBack} accessibilityRole="button" style={s.close}>
            <Text style={{ color: '#fff', fontWeight: '700' }}>Zavřít</Text>
          </Pressable>
        </View>
        {ambulance ? (
          <Pressable onPress={() => Linking.openURL(`tel:${ambulance.number}`)} accessibilityRole="button" style={s.call}>
            <Text style={s.callText}>Volat {ambulance.label === 'Záchranka' ? 'záchranku' : 'tísňovou linku'} {ambulance.number}</Text>
          </Pressable>
        ) : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={ui.body}>
        <Text style={ui.muted}>{isWeb ? 'Klikněte na Přehrát.' : 'Ťukněte na Přehrát a ukažte telefon.'} Fráze jsou v jazyce cíle cesty ({g.language.name}).</Text>
        {noVoice ? (
          <Card>
            <Text style={ui.strong}>{isWeb ? 'V počítači' : 'V telefonu'} chybí hlas pro {g.language.name}.</Text>
            <Text style={ui.muted}>
              {isWeb ? `Windows: Nastavení → Čas a jazyk → Řeč → Přidat hlasy → ${g.language.name}. Často pomůže otevřít aplikaci v Microsoft Edge, ten má hlasů víc.` : `iPhone: Nastavení → Zpřístupnění → Předčítaný obsah → Hlasy → ${g.language.name}, stáhnout. Android: Nastavení → Převod textu na řeč → nainstalovat hlasová data.`}{' '}
              Do té doby frázi prostě ukažte, je napsaná velkým písmem.
            </Text>
          </Card>
        ) : null}
        {c.phrases.map((p) => (
          <Card key={p.cs} style={s.phrase}>
            <View style={{ flex: 1 }}>
              <Text style={s.cs}>{p.cs}</Text>
              <Text style={s.local}>{p.local}</Text>
            </View>
            <Button title={playing === p.local ? 'Hraje…' : 'Přehrát'} onPress={() => play(p.local)} />
          </Card>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  header: { backgroundColor: colors.red, paddingHorizontal: 20, paddingBottom: 20 },
  inner: { width: '100%', maxWidth: CONTENT_WIDTH - 40, alignSelf: 'center' },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: '#fff', fontSize: 28, fontWeight: '800' },
  close: { minHeight: 44, paddingHorizontal: 16, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.2)', justifyContent: 'center' },
  call: { marginTop: 12, backgroundColor: '#fff', borderRadius: 12, padding: 14 },
  callText: { color: colors.redDark, fontWeight: '800', fontSize: 18 },
  phrase: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cs: { fontWeight: '800', fontSize: 18, color: colors.text },
  local: { fontSize: 22, marginTop: 4, color: colors.text },
});

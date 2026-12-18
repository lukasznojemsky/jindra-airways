import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';
import { Button, Card, Label, styles as ui } from './ui';

// Aktuální průvodce od Clauda. Počítá se na serveru (Edge Function "pruvodce"), výsledek se uloží
// a oba telefony ho pak jen čtou. Klíč ke Claude API v telefonu není.

type Guide = {
  shrnuti: string;
  misto?: string;
  mistni_tipy?: string[];
  vstup: string;
  zdravi: string;
  bezpecnost: string;
  zvyklosti: string;
  penize: string;
  tipy: string[];
  zdroje: string[];
};

const sections: { key: keyof Guide; title: string }[] = [
  { key: 'vstup', title: 'Vstup a doklady' },
  { key: 'zdravi', title: 'Zdraví' },
  { key: 'bezpecnost', title: 'Bezpečnost' },
  { key: 'zvyklosti', title: 'Zvyklosti' },
  { key: 'penize', title: 'Peníze' },
];

export function GuideCard({ tripId }: { tripId: string }) {
  const [guide, setGuide] = useState<Guide | null>(null);
  const [createdAt, setCreatedAt] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setGuide(null);
    supabase
      ?.from('destination_guides')
      .select('content,created_at')
      .eq('trip_id', tripId)
      .maybeSingle()
      .then(({ data }) => {
        if (data && (data.content as any)?.shrnuti) {
          setGuide(data.content as Guide);
          setCreatedAt(data.created_at);
        }
      });
  }, [tripId]);

  if (!supabase) return null;

  const load = async (refresh: boolean) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase!.functions.invoke('pruvodce', { body: { tripId, refresh } });
    setBusy(false);
    if (err || data?.error) {
      let msg = data?.error as string | undefined;
      try {
        msg = msg ?? (await (err as any)?.context?.json())?.error;
      } catch {}
      setError(msg ?? 'Průvodce se nepodařilo připravit. Zkuste to později.');
      return;
    }
    setGuide(data.guide);
    setCreatedAt(data.createdAt);
    setOpen(true);
  };

  if (busy) {
    return (
      <Card style={{ gap: 10, alignItems: 'center' }}>
        <ActivityIndicator color={colors.navy} />
        <Text style={ui.muted}>Claude hledá aktuální informace, chvíli to potrvá (do minuty).</Text>
      </Card>
    );
  }

  if (!guide) {
    return (
      <Card style={{ gap: 10 }}>
        <Label>Průvodce zemí</Label>
        <Text style={ui.muted}>Claude dohledá na webu vstupní podmínky, očkování, bezpečnost a tipy a triky přímo pro místo, kde budete bydlet.</Text>
        {error ? <Text style={{ color: colors.red }}>{error}</Text> : null}
        <Button title="Připravit průvodce" onPress={() => load(false)} />
      </Card>
    );
  }

  return (
    <Card style={{ gap: 10 }}>
      <Label>Průvodce zemí od Clauda</Label>
      <Text style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>{guide.shrnuti}</Text>
      {guide.mistni_tipy?.length ? (
        <View style={{ gap: 2 }}>
          <Text style={ui.strong}>Tipy a triky{guide.misto ? `: ${guide.misto}` : ' pro místo'}</Text>
          {guide.mistni_tipy.map((t) => (
            <Text key={t} style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>
              • {t}
            </Text>
          ))}
        </View>
      ) : (
        <Button title="Doplnit tipy pro konkrétní místo" variant="light" onPress={() => load(true)} />
      )}
      {open ? (
        <>
          {sections.map((s) =>
            guide[s.key] ? (
              <View key={s.key} style={{ gap: 2 }}>
                <Text style={ui.strong}>{s.title}</Text>
                <Text style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>{guide[s.key] as string}</Text>
              </View>
            ) : null,
          )}
          {guide.tipy?.length ? (
            <View style={{ gap: 2 }}>
              <Text style={ui.strong}>Tipy pro termín cesty</Text>
              {guide.tipy.map((t) => (
                <Text key={t} style={{ fontSize: 15, lineHeight: 22, color: colors.text }}>
                  • {t}
                </Text>
              ))}
            </View>
          ) : null}
          {guide.zdroje?.length ? (
            <View style={{ gap: 2 }}>
              <Text style={ui.muted}>Zdroje:</Text>
              {guide.zdroje.slice(0, 6).map((z) =>
                /^https:\/\//.test(z) ? (
                  <Pressable key={z} onPress={() => Linking.openURL(z)} accessibilityRole="link">
                    <Text style={{ color: colors.navy2, fontSize: 13 }} numberOfLines={1}>
                      {z}
                    </Text>
                  </Pressable>
                ) : (
                  <Text key={z} style={ui.muted}>
                    {z}
                  </Text>
                ),
              )}
            </View>
          ) : null}
        </>
      ) : null}
      <Button title={open ? 'Skrýt podrobnosti' : 'Zobrazit celý průvodce'} variant="light" onPress={() => setOpen(!open)} />
      {createdAt ? <Text style={ui.muted}>Připraveno {new Date(createdAt).toLocaleDateString('cs-CZ')}. Obnovit jde nejdřív po týdnu.</Text> : null}
      {error ? <Text style={{ color: colors.red }}>{error}</Text> : null}
      {createdAt && Date.now() - new Date(createdAt).getTime() > 7 * 86400000 ? <Button title="Obnovit průvodce" variant="light" onPress={() => load(true)} /> : null}
    </Card>
  );
}

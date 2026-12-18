import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, View } from 'react-native';
import { supabase } from '@/lib/supabase';
import { currentStop, stopsFor, type Stop } from '@/lib/stops';
import type { Trip } from '@/state/data';
import { colors } from '@/theme';
import { Chips } from './form';
import { Button, Card, Label, styles as ui } from './ui';

// Místní průvodce po zastávkách: tipy a triky, restaurace a místa pro město, kde zrovna bydlí.
// Zastávky se berou z hotelů a letů v harmonogramu, výchozí je ta, kde jsou dnes.

type Local = {
  misto: string;
  tipy: string[];
  restaurace: { nazev: string; kuchyne: string; proc: string; cena: string; adresa: string }[];
  mista: { nazev: string; proc: string; tip: string }[];
  zdroje: string[];
  created_at: string;
};

const text = { fontSize: 15, lineHeight: 22, color: colors.text } as const;
const mapUrl = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

export function LocalGuideCard({ trip }: { trip: Trip }) {
  const stops = useMemo(
    () => stopsFor(trip.schedule.map((i) => ({ id: i.id, kind: i.kind, title: i.title, startsAt: i.startsAt, to: i.to })), trip),
    [trip],
  );
  const [key, setKey] = useState(() => currentStop(stops).key);
  const [saved, setSaved] = useState<Record<string, Local>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!stops.some((s) => s.key === key)) setKey(currentStop(stops).key);
  }, [stops, key]);

  useEffect(() => {
    setSaved({});
    supabase
      ?.from('destination_guides')
      .select('content')
      .eq('trip_id', trip.id)
      .maybeSingle()
      .then(({ data }) => setSaved(((data?.content as any)?.stops ?? {}) as Record<string, Local>));
  }, [trip.id]);

  if (!supabase) return null;
  const stop: Stop = stops.find((s) => s.key === key) ?? stops[0];
  const local = saved[stop.key];
  const old = local && Date.now() - new Date(local.created_at).getTime() > 7 * 86400000;

  const load = async (refresh: boolean) => {
    setBusy(true);
    setError(null);
    const { data, error: err } = await supabase!.functions.invoke('pruvodce', { body: { tripId: trip.id, refresh, stop } });
    setBusy(false);
    if (err || data?.error || !data?.local) {
      let msg = data?.error as string | undefined;
      try {
        msg = msg ?? (await (err as any)?.context?.json())?.error;
      } catch {}
      setError(msg ?? 'Tipy se nepodařilo připravit. Zkuste to později.');
      return;
    }
    setSaved((m) => ({ ...m, [stop.key]: data.local }));
  };

  return (
    <Card style={{ gap: 10 }}>
      <Label>Tipy na místě</Label>
      {stops.length > 1 ? (
        <Chips options={stops.map((s) => ({ value: s.key, label: s.label }))} value={stop.key} onChange={setKey} />
      ) : null}
      {busy ? (
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 8 }}>
          <ActivityIndicator color={colors.navy} />
          <Text style={ui.muted}>Claude hledá tipy, restaurace a místa pro {stop.label} (do minuty).</Text>
        </View>
      ) : !local ? (
        <>
          <Text style={ui.muted}>
            Tipy a triky, ověřené restaurace a zajímavá místa přímo pro {stop.hotel ? `okolí ubytování ${stop.hotel}` : stop.label}.
          </Text>
          <Button title={`Připravit tipy: ${stop.label}`} onPress={() => load(false)} />
        </>
      ) : (
        <>
          <Text style={ui.strong}>{local.misto}</Text>
          {local.tipy.map((t) => (
            <Text key={t} style={text}>
              • {t}
            </Text>
          ))}
          {local.restaurace?.length ? (
            <View style={{ gap: 8 }}>
              <Text style={ui.strong}>Kde se najíst</Text>
              {local.restaurace.map((r) => (
                <Pressable key={r.nazev} onPress={() => Linking.openURL(mapUrl(`${r.nazev}, ${r.adresa}`))} accessibilityRole="link">
                  <Text style={[text, { fontWeight: '700' }]}>
                    {r.nazev} <Text style={ui.muted}>· {r.kuchyne} · {r.cena}</Text>
                  </Text>
                  <Text style={text}>{r.proc}</Text>
                  <Text style={{ color: colors.navy2, fontSize: 13 }}>📍 {r.adresa} (otevřít v mapě)</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          {local.mista?.length ? (
            <View style={{ gap: 8 }}>
              <Text style={ui.strong}>Co vidět v okolí</Text>
              {local.mista.map((m) => (
                <Pressable key={m.nazev} onPress={() => Linking.openURL(mapUrl(`${m.nazev}, ${local.misto}`))} accessibilityRole="link">
                  <Text style={[text, { fontWeight: '700' }]}>{m.nazev}</Text>
                  <Text style={text}>{m.proc}</Text>
                  <Text style={ui.muted}>💡 {m.tip}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}
          <Text style={ui.muted}>Připraveno {new Date(local.created_at).toLocaleDateString('cs-CZ')}. Ťuknutím na podnik nebo místo ho otevřete v mapě.</Text>
          {old ? <Button title="Obnovit tipy" variant="light" onPress={() => load(true)} /> : null}
        </>
      )}
      {error ? <Text style={{ color: colors.red }}>{error}</Text> : null}
    </Card>
  );
}

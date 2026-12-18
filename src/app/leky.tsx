import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Chips, Field, TimeField, confirmDelete } from '@/components/form';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { medTimeIn, type MedMode, type Medication } from '@/lib/meds';
import { getAirport } from '@/lib/places';
import { hoursFromPrague, signedHours } from '@/lib/time';
import type { Traveler } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

type Draft = { id?: string; holder: Traveler; name: string; timesHome: string[]; mode: MedMode };

const modes = [
  { value: 'local' as MedMode, label: 'Podle místních hodin' },
  { value: 'home' as MedMode, label: 'Držet pražský čas' },
];

export default function MedsScreen() {
  const { meds, saveMed, deleteMed, trip, me } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const dest = getAirport(trip?.to);
  const shift = dest ? hoursFromPrague(dest.tz) : 0;

  const row = (m: Medication) => (
    <Pressable key={m.id} onPress={() => setDraft({ ...m })} accessibilityRole="button" style={ui.row}>
      <Text style={{ fontSize: 22 }}>💊</Text>
      <View style={{ flex: 1 }}>
        <Text style={ui.strong}>
          {m.name} · {m.holder}
        </Text>
        <Text style={ui.muted}>Doma: {m.timesHome.join(', ')}</Text>
        {dest && shift !== 0 ? (
          <Text style={[ui.muted, { color: colors.navy2, fontWeight: '700' }]}>
            V {dest.city}: {m.timesHome.map((t) => medTimeIn(t, m.mode, dest.tz)).join(', ')} místního času
          </Text>
        ) : null}
      </View>
    </Pressable>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Léky a připomínky" subtitle={dest && shift !== 0 ? `${dest.city}: ${signedHours(shift)} oproti Praze` : 'Připomínky podle času doma i na cestě'} onBack={() => router.back()} />
        <View style={ui.body}>
          {meds.length ? <Card style={{ paddingVertical: 0 }}>{meds.map(row)}</Card> : null}

          {draft ? (
            <Card style={{ gap: 14 }}>
              <Chips label="Pro koho" value={draft.holder} onChange={(holder) => setDraft({ ...draft, holder })} options={[{ value: 'Jirka', label: 'Jirka' }, { value: 'Draha', label: 'Draha' }]} />
              <Field label="Název léku" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} placeholder="Např. Prestarium" />
              <Label>Kdy se bere doma (pražský čas)</Label>
              {draft.timesHome.map((t, i) => (
                <View key={i} style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-end' }}>
                  <TimeField label={`${i + 1}. dávka`} value={t} onChange={(v) => setDraft({ ...draft, timesHome: draft.timesHome.map((x, j) => (j === i ? v : x)) })} />
                  {draft.timesHome.length > 1 ? (
                    <Button title="Odebrat" variant="light" onPress={() => setDraft({ ...draft, timesHome: draft.timesHome.filter((_, j) => j !== i) })} />
                  ) : null}
                </View>
              ))}
              <Button title="+ Další dávka" variant="light" onPress={() => setDraft({ ...draft, timesHome: [...draft.timesHome, '20:00'] })} />
              <Chips label="Na cestě v jiném časovém pásmu" value={draft.mode} onChange={(mode) => setDraft({ ...draft, mode })} options={modes} />
              <Text style={ui.muted}>
                {draft.mode === 'local'
                  ? 'Lék se bere ve stejnou hodinu podle místních hodin (třeba v 8 ráno i v Thajsku). Vhodné pro většinu léků.'
                  : 'Lék se bere ve stejný okamžik jako doma, aby odstup dávek zůstal stejný. U léků, kde na tom záleží, se poraďte s lékařem.'}
              </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  title="Uložit"
                  style={[{ flex: 1 }, !draft.name.trim() && { opacity: 0.4 }]}
                  onPress={
                    draft.name.trim()
                      ? async () => {
                          await saveMed({ ...draft, name: draft.name.trim(), timesHome: [...new Set(draft.timesHome)].sort() });
                          setDraft(null);
                        }
                      : undefined
                  }
                />
                <Button title="Zrušit" variant="light" onPress={() => setDraft(null)} />
              </View>
              {draft.id ? (
                <Button
                  title="Smazat lék"
                  variant="light"
                  onPress={() =>
                    confirmDelete(draft.name, () => {
                      deleteMed(draft.id!);
                      setDraft(null);
                    })
                  }
                />
              ) : null}
            </Card>
          ) : (
            <Button title="+ Přidat lék" onPress={() => setDraft({ holder: me, name: '', timesHome: ['08:00'], mode: 'local' })} />
          )}
          <Text style={ui.muted}>Připomínka zazvoní jen na telefonu toho, komu lék patří (nastavíte v Nastavení upozornění).</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

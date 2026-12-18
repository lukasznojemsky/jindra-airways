import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Chips, DateField, confirmDelete } from '@/components/form';
import { Button, Card, ScreenHeader, styles as ui } from '@/components/ui';
import { documentStatus, type DocStatus } from '@/lib/documents';
import { guideFor } from '@/lib/guide';
import { addDays, czDate, isoDay } from '@/lib/time';
import { documentKinds, type DocumentKind, type TravelDocument } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const statusInfo: Record<DocStatus, { color: string; text: string }> = {
  ok: { color: colors.green, text: 'platný' },
  soon: { color: '#E39B2D', text: 'brzy vyprší' },
  invalidForTrip: { color: colors.red, text: 'na příští cestu nestačí' },
  expired: { color: colors.red, text: 'propadlý' },
};

type Draft = { id?: string; kind: DocumentKind; owner: TravelDocument['owner']; validUntil: string };

export default function DocumentsScreen() {
  const { documents, trip, saveDocument, deleteDocument } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const today = new Date();
  const months = guideFor(trip?.countryCode).passportMonths ?? 0;

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader title="Doklady" subtitle="Ukládá se jen platnost. Žádné fotky, skeny ani čísla." onBack={() => router.back()} />
      <View style={ui.body}>
        {documents.length ? (
          <Card style={{ paddingVertical: 4 }}>
            {documents.map((d, i) => {
              const st = statusInfo[documentStatus(d.validUntil, today, trip?.endDate, d.kind === 'Pas' ? months : 0)];
              return (
                <Pressable
                  key={d.id}
                  onPress={() => setDraft({ id: d.id, kind: d.kind, owner: d.owner, validUntil: d.validUntil })}
                  accessibilityRole="button"
                  accessibilityHint="Ťukněte pro úpravu"
                  style={[ui.row, i === documents.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: st.color }} />
                  <View style={{ flex: 1 }}>
                    <Text style={ui.strong}>
                      {d.kind} · {d.owner}
                    </Text>
                    <Text style={ui.muted}>
                      do {czDate(d.validUntil)} · {st.text}
                    </Text>
                  </View>
                  <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text>
                </Pressable>
              );
            })}
          </Card>
        ) : (
          <Card>
            <Text style={ui.muted}>Zatím žádné doklady.</Text>
          </Card>
        )}

        {draft ? (
          <Card style={{ gap: 14 }}>
            <Chips label="Doklad" value={draft.kind} onChange={(kind) => setDraft({ ...draft, kind })} options={documentKinds.map((k) => ({ value: k, label: k }))} />
            <Chips label="Komu patří" value={draft.owner} onChange={(owner) => setDraft({ ...draft, owner })} options={[{ value: 'Jirka', label: 'Jirka' }, { value: 'Draha', label: 'Draha' }, { value: 'oba', label: 'Oba' }]} />
            <DateField label="Platí do" value={draft.validUntil} onChange={(validUntil) => setDraft({ ...draft, validUntil })} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button
                title="Uložit"
                style={{ flex: 1 }}
                onPress={async () => {
                  await saveDocument(draft);
                  setDraft(null);
                }}
              />
              <Button title="Zrušit" variant="light" onPress={() => setDraft(null)} />
            </View>
            {draft.id ? (
              <Button
                title="Smazat doklad"
                variant="light"
                onPress={() =>
                  confirmDelete(`${draft.kind} (${draft.owner})`, () => {
                    deleteDocument(draft.id!);
                    setDraft(null);
                  })
                }
              />
            ) : null}
          </Card>
        ) : (
          <Button title="+ Přidat doklad" onPress={() => setDraft({ kind: 'Pas', owner: 'Jirka', validUntil: addDays(isoDay(new Date()), 365 * 5) })} />
        )}
        <Text style={ui.muted}>Upozornění přijde měsíc před koncem platnosti. Když doklad nebude stačit na naplánovanou cestu, aplikace upozorní 2 měsíce před odletem.</Text>
      </View>
    </ScrollView>
  );
}

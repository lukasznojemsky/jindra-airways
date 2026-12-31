import * as DocumentPicker from 'expo-document-picker';
import { File as LocalFile } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { showDialog } from '@/components/dialog';
import { DropZone } from '@/components/drop-zone';
import { AirportField, Chips, DateField, Field } from '@/components/form';
import { IconTick } from '@/components/icons';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { dateRange } from '@/lib/format';
import { countryName, getAirport } from '@/lib/places';
import { importItems, matchTrip, tripSuggestion, type ImportItem, type ParsedReservation } from '@/lib/reservation';
import { isWeb } from '@/lib/platform';
import { readReservationFile } from '@/lib/pick-file';
import { supabase } from '@/lib/supabase';
import { tripTypes, type TripType } from '@/lib/templates';
import { czDate, isoDay } from '@/lib/time';
import { useStore } from '@/state/store';
import { goBack } from '@/lib/nav';
import { colors } from '@/theme';

// Přečtení rezervace z fotky nebo PDF. Soubor se pošle na server, Claude z něj vypíše položky
// a soubor se hned zahodí. Nic se neuloží, dokud položky nezkontrolujete a nepotvrdíte.

const kindIcon: Record<string, string> = { flight: '✈️', hotel: '🏨', transfer: '🚐', excursion: '🗺️', other: '📌' };

type NewTripDraft = { name: string; destAirport?: string; startDate: string; endDate: string; tripType: TripType };

export default function ReservationScreen() {
  const { trips, createTrip, addScheduleItems, selectTrip } = useStore();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [parsed, setParsed] = useState<ParsedReservation | null>(null);
  const [items, setItems] = useState<ImportItem[]>([]);
  const [chosen, setChosen] = useState<Set<string>>(new Set());
  const [target, setTarget] = useState<string>('new');
  const [draft, setDraft] = useState<NewTripDraft | null>(null);
  const today = isoDay(new Date());
  const upcoming = trips.filter((t) => t.endDate >= today);

  const send = async (base64: string, mediaType: string) => {
    if (!supabase) return setError('Čtení rezervací funguje jen v aplikaci napojené na databázi.');
    setBusy('Claude čte rezervaci, chvilku strpení…');
    setError(null);
    const { data, error: err } = await supabase.functions.invoke('rezervace', { body: { fileData: base64, mediaType } });
    setBusy(null);
    if (err || data?.error) {
      let msg = data?.error as string | undefined;
      try {
        msg = msg ?? (await (err as any)?.context?.json())?.error;
      } catch {}
      return setError(msg ?? 'Rezervaci se nepodařilo přečíst. Zkuste to znovu.');
    }
    const r = data.result as ParsedReservation;
    if (!r.is_reservation || r.items.length === 0) {
      return setError(r.note ?? 'V souboru jsem nenašel žádnou rezervaci. Zkuste ostřejší fotku nebo jiný soubor.');
    }
    // Položky bez letiště se ukazují v čase destinace cesty, které rezervace nejspíš patří.
    const guessTrip = matchTrip(trips, importItems(r, 'Europe/Prague'));
    const list = importItems(r, guessTrip?.tz ?? getAirport(r.trip.dest_airport)?.tz ?? 'Europe/Prague');
    setParsed(r);
    setItems(list);
    setChosen(new Set(list.map((i) => i.key)));
    setTarget(guessTrip?.id ?? 'new');
    const s = tripSuggestion(r, list);
    setDraft({ name: s.name, destAirport: s.destAirport, startDate: s.startDate ?? today, endDate: s.endDate ?? today, tripType: s.tripType });
  };

  const fromCamera = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) return setError('Aplikace nemá povolený fotoaparát. Povolte ho v Nastavení telefonu.');
    const res = await ImagePicker.launchCameraAsync({ quality: 0.6, base64: true });
    if (!res.canceled && res.assets[0]?.base64) send(res.assets[0].base64, 'image/jpeg');
  };
  const fromGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6, base64: true });
    if (!res.canceled && res.assets[0]?.base64) send(res.assets[0].base64, 'image/jpeg');
  };
  const fromPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({ type: 'application/pdf', copyToCacheDirectory: true });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    if ((asset.size ?? 0) > 7_000_000) return setError('PDF je moc velké (víc než 7 MB).');
    setBusy('Načítám PDF…');
    try {
      const base64 = await new LocalFile(asset.uri).base64();
      send(base64, 'application/pdf');
    } catch {
      setBusy(null);
      setError('PDF se nepodařilo načíst.');
    }
  };

  // Prohlížeč: PDF nebo fotka z počítače.
  const fromComputer = async (file: File) => {
    setError(null);
    setBusy('Načítám soubor…');
    try {
      const f = await readReservationFile(file);
      await send(f.base64, f.mediaType);
    } catch (e) {
      setBusy(null);
      setError(e instanceof Error ? e.message : 'Soubor se nepodařilo načíst.');
    }
  };

  const save = async () => {
    const selected = items.filter((i) => chosen.has(i.key));
    if (!selected.length) return;
    setBusy('Ukládám…');
    let tripId: string | null = target;
    if (target === 'new') {
      if (!draft?.destAirport) {
        setBusy(null);
        return setError('Vyberte cílové letiště nové cesty.');
      }
      const dest = getAirport(draft.destAirport)!;
      tripId = await createTrip({
        name: draft.name.trim() || `${countryName(dest.country)}: ${dest.city}`,
        destAirport: dest.code,
        tripType: draft.tripType,
        startDate: draft.startDate,
        endDate: draft.endDate < draft.startDate ? draft.startDate : draft.endDate,
      });
    }
    const ok = tripId ? await addScheduleItems(tripId, selected) : false;
    setBusy(null);
    if (ok && tripId) {
      selectTrip(tripId);
      showDialog('Hotovo', `Do harmonogramu přibylo položek: ${selected.length}.`);
      router.replace('/cesty');
    }
  };

  const toggle = (key: string) =>
    setChosen((c) => {
      const n = new Set(c);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <ScreenHeader kicker="Rezervace" title="Přečíst rezervaci" subtitle="Z fotky papíru od cestovky nebo z PDF" onBack={goBack} />
      <View style={ui.body}>
        {busy ? (
          <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 24 }}>
            <ActivityIndicator color={colors.navy} />
            <Text style={ui.muted}>{busy}</Text>
          </Card>
        ) : null}
        {error ? (
          <Card style={{ backgroundColor: colors.redSoft }}>
            <Text style={ui.strong}>{error}</Text>
          </Card>
        ) : null}

        {!parsed && !busy ? (
          <>
            {isWeb ? <DropZone onFile={fromComputer} /> : <Card style={{ gap: 10 }}>
              <Button title="📷 Vyfotit rezervaci" onPress={fromCamera} />
              <Button title="🖼️ Vybrat fotku z galerie" variant="light" onPress={fromGallery} />
              <Button title="📄 Vybrat PDF" variant="light" onPress={fromPdf} />
            </Card>}
            <Text style={ui.muted}>
              Claude z rezervace vypíše lety, hotely a transfery. Před uložením vše uvidíte a můžete odškrtnout, co nechcete. Fotka ani soubor se nikam neukládají. Doklady totožnosti (pas, občanku) sem prosím nefoťte.
            </Text>
          </>
        ) : null}

        {parsed && !busy ? (
          <>
            {parsed.note ? (
              <Card style={{ backgroundColor: colors.amberSoft }}>
                <Text style={ui.strong}>{parsed.note}</Text>
              </Card>
            ) : null}
            <Label>Nalezené položky</Label>
            <Card style={{ paddingVertical: 4 }}>
              {items.map((i, idx) => (
                <Pressable
                  key={i.key}
                  onPress={() => toggle(i.key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: chosen.has(i.key) }}
                  style={[ui.row, idx === items.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={[s.box, chosen.has(i.key) && s.boxOn]}>{chosen.has(i.key) ? <IconTick /> : null}</View>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.strong}>
                      {kindIcon[i.kind]} {i.title}
                    </Text>
                    <Text style={ui.muted}>
                      {czDate(i.day)} {i.timeGuessed ? '(čas neuveden)' : `v ${i.time}`}
                      {i.from && i.to ? ` · ${i.from} → ${i.to}` : ''}
                      {i.bookingRef ? ` · ${i.bookingRef}` : ''}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </Card>
            <Text style={ui.muted}>Položky bez času se uloží jako „Ke kontrole“, ať je doplníte.</Text>

            <Label>Kam uložit</Label>
            <Chips
              value={target}
              onChange={setTarget}
              options={[...upcoming.map((t) => ({ value: t.id, label: `${t.name} (${dateRange(t.startDate, t.endDate)})` })), { value: 'new', label: '+ Nová cesta' }]}
            />
            {target === 'new' && draft ? (
              <Card style={{ gap: 12 }}>
                <AirportField label="Cílové letiště" value={draft.destAirport} onChange={(destAirport) => setDraft({ ...draft, destAirport })} />
                <Field label="Název cesty" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} placeholder="Doplní se podle cíle" />
                <Chips label="Typ dovolené" value={draft.tripType} onChange={(tripType) => setDraft({ ...draft, tripType })} options={tripTypes.map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }))} />
                <View style={{ flexDirection: 'row', gap: 12 }}>
                  <DateField label="Odlet" value={draft.startDate} onChange={(startDate) => setDraft({ ...draft, startDate })} />
                  <DateField label="Návrat" value={draft.endDate} onChange={(endDate) => setDraft({ ...draft, endDate })} />
                </View>
              </Card>
            ) : null}

            <Button title={`Uložit vybrané (${chosen.size})`} onPress={chosen.size ? save : undefined} style={!chosen.size && { opacity: 0.4 }} />
            <Button
              title="Přečíst jinou rezervaci"
              variant="light"
              onPress={() => {
                setParsed(null);
                setItems([]);
                setError(null);
              }}
            />
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green, borderColor: colors.green },
});

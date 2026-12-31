import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AirportField, Chips, DateField, Field, TimeField } from '@/components/form';
import { Button, Card, ScreenHeader, styles as ui } from '@/components/ui';
import { countryName, getAirport } from '@/lib/places';
import { scheduleKinds, type ScheduleKind } from '@/state/data';
import { goBack } from '@/lib/nav';
import { useStore } from '@/state/store';

const checkinOptions = [
  { value: '24', label: '24 h' },
  { value: '30', label: '30 h' },
  { value: '48', label: '48 h' },
  { value: '0', label: 'Nevím' },
];

export default function NewScheduleItemScreen() {
  const { tripId } = useLocalSearchParams<{ tripId: string }>();
  const { trips, addScheduleItem } = useStore();
  const trip = trips.find((t) => t.id === tripId);
  const [kind, setKind] = useState<ScheduleKind>('flight');
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(trip?.startDate ?? '2027-01-01');
  const [time, setTime] = useState('10:00');
  const [from, setFrom] = useState<string | undefined>(trip && trip.schedule.length === 0 ? 'PRG' : undefined);
  const [to, setTo] = useState<string | undefined>();
  const [ref, setRef] = useState('');
  const [checkin, setCheckin] = useState('24');
  const [busy, setBusy] = useState(false);
  if (!trip) return null;

  const isFlight = kind === 'flight';
  const a = getAirport(from);
  const b = getAirport(to);
  // Čas odletu je vždy místní na letišti odletu, ostatní položky v čase destinace.
  const tz = isFlight ? (a?.tz ?? 'Europe/Prague') : trip.tz;
  const autoTitle = isFlight && a && b ? `Let ${a.city} → ${b.city}` : '';
  const finalTitle = title.trim() || autoTitle;
  const valid = finalTitle.length > 0 && (!isFlight || (a && b));

  const save = async () => {
    setBusy(true);
    await addScheduleItem({
      tripId: trip.id,
      kind,
      title: finalTitle,
      day,
      time,
      tz,
      from: isFlight ? from : undefined,
      to: isFlight ? to : undefined,
      bookingRef: ref.trim(),
      checkinHoursBefore: isFlight ? Number(checkin) || null : null,
    });
    setBusy(false);
    goBack();
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
        <ScreenHeader kicker={trip.name} title="Nová položka" onBack={goBack} />
        <View style={ui.body}>
          <Card style={{ gap: 14 }}>
            <Chips value={kind} onChange={setKind} options={scheduleKinds.map((k) => ({ value: k.kind, label: k.label }))} />
            {isFlight ? (
              <>
                <AirportField label="Odkud" value={from} onChange={setFrom} />
                <AirportField label="Kam" value={to} onChange={setTo} />
              </>
            ) : null}
            <Field label="Název" value={title} onChangeText={setTitle} placeholder={autoTitle || 'Např. Hotel Sunrise, 4 noci'} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <DateField label="Den" value={day} onChange={setDay} />
              <TimeField label={isFlight ? 'Odlet' : 'Čas'} value={time} onChange={setTime} />
            </View>
            <Text style={ui.muted}>
              Čas zadávejte místní: {isFlight ? (a ? `${a.city}, ${countryName(a.country)}` : 'na letišti odletu') : `v destinaci (${countryName(trip.countryCode)})`}.
            </Text>
            <Field label="Rezervační kód (nepovinné)" value={ref} onChangeText={setRef} autoCapitalize="characters" placeholder="Např. ABC123" />
            {isFlight ? <Chips label="Online check-in se otevírá před odletem" value={checkin} onChange={setCheckin} options={checkinOptions} /> : null}
          </Card>
          <Button title={busy ? 'Ukládám…' : 'Uložit do harmonogramu'} onPress={valid && !busy ? save : undefined} style={!valid && { opacity: 0.4 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

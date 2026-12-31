import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import { AirportField, Chips, DateField, Field } from '@/components/form';
import { Button, Card, ScreenHeader, styles as ui } from '@/components/ui';
import { countryName, getAirport } from '@/lib/places';
import { tripTypes, type TripType } from '@/lib/templates';
import { addDays, isoDay } from '@/lib/time';
import { useStore } from '@/state/store';
import { goBack } from '@/lib/nav';
import { colors } from '@/theme';

export default function NewTripScreen() {
  const { createTrip } = useStore();
  const [dest, setDest] = useState<string | undefined>();
  const [name, setName] = useState('');
  const [type, setType] = useState<TripType>('moře');
  const start0 = addDays(isoDay(new Date()), 30);
  const [start, setStart] = useState(start0);
  const [end, setEnd] = useState(addDays(start0, 10));
  const [busy, setBusy] = useState(false);
  const airport = getAirport(dest);
  const suggested = airport ? `${countryName(airport.country)}: ${airport.city}` : '';
  const valid = !!airport && end >= start;

  const save = async () => {
    if (!airport) return;
    setBusy(true);
    const id = await createTrip({ name: name.trim() || suggested, destAirport: airport.code, tripType: type, startDate: start, endDate: end });
    setBusy(false);
    if (id) router.replace('/cesty');
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
        <ScreenHeader kicker="Nová cesta" title="Kam to bude?" onBack={goBack} />
        <View style={ui.body}>
          <Card style={{ gap: 14 }}>
            <AirportField label="Cílové letiště" value={dest} onChange={setDest} />
            <Field label="Název cesty" value={name} onChangeText={setName} placeholder={suggested || 'Např. Thajsko: Bangkok a Krabi'} />
            <Chips label="Typ dovolené" value={type} onChange={setType} options={tripTypes.map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) }))} />
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <DateField
                label="Odlet"
                value={start}
                onChange={(d) => {
                  setStart(d);
                  if (end < d) setEnd(addDays(d, 7));
                }}
              />
              <DateField label="Návrat" value={end} onChange={setEnd} />
            </View>
            {end < start ? <Text style={{ color: colors.red }}>Návrat musí být po odletu.</Text> : null}
          </Card>
          <Text style={ui.muted}>Checklist se připraví sám podle typu dovolené a země. Lety a hotely pak přidáte v harmonogramu.</Text>
          <Button title={busy ? 'Ukládám…' : 'Založit cestu'} onPress={valid && !busy ? save : undefined} style={!valid && { opacity: 0.4 }} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

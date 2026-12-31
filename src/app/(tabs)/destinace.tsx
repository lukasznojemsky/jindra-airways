import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { GuideCard } from '@/components/guide-card';
import { LocalGuideCard } from '@/components/local-guide-card';
import { Columns } from '@/components/layout';
import { Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { guideFor, mzvUrl } from '@/lib/guide';
import { countryCurrency, countryName, flag, getAirport } from '@/lib/places';
import { hoursFromPrague, signedHours } from '@/lib/time';
import { usePlacePhoto, useRates, useWeather } from '@/lib/use-online';
import { weatherIcon, weatherText } from '@/lib/weather';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const fmt = (n: number) => n.toLocaleString('cs-CZ', { maximumFractionDigits: n < 10 ? 2 : 0 });
const weekday = (iso: string) => new Date(iso + 'T12:00:00Z').toLocaleDateString('cs-CZ', { weekday: 'short', timeZone: 'UTC' });

export default function DestinationScreen() {
  const { trip } = useStore();
  const airport = getAirport(trip?.to);
  const cc = trip?.countryCode ?? 'CZ';
  const g = guideFor(cc);
  const currency = countryCurrency(cc);
  const rates = useRates();
  const weather = useWeather(airport?.lat, airport?.lon);
  const photo = usePlacePhoto(airport?.city, trip ? countryName(cc) : undefined);
  const [amount, setAmount] = useState('100');
  const rate = currency === 'CZK' ? 1 : rates?.czkPer[currency];
  const czk = (Number(amount.replace(',', '.')) || 0) * (rate ?? 0);
  const shift = airport ? hoursFromPrague(airport.tz) : 0;

  if (!trip) {
    return (
      <ScrollView style={ui.screen}>
        <ScreenHeader kicker="Destinace" title="Kam poletíme?" />
        <View style={ui.body}>
          <Card>
            <Text style={ui.strong}>Informace o zemi se ukážou k nejbližší cestě.</Text>
          </Card>
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <ScreenHeader
        kicker={`Destinace ${flag(cc)}`}
        title={countryName(cc)}
        photo={photo}
        subtitle={`${airport?.city ?? ''}${airport ? ` · čas ${shift === 0 ? 'stejný jako v Praze' : `${signedHours(shift)} oproti Praze`}` : ''}`}
      />
      <View style={ui.body}>
        <Columns
          left={
            <>
        <LocalGuideCard trip={trip} />
        <GuideCard tripId={trip.id} />
            </>
          }
          right={
            <>

        {currency && currency !== 'CZK' ? (
          <Card>
            <Label>Měna: {currency}</Label>
            <View style={s.calc}>
              <TextInput value={amount} onChangeText={setAmount} keyboardType="decimal-pad" style={s.input} accessibilityLabel={`Částka v ${currency}`} />
              <Text style={ui.strong}>{currency} =</Text>
              <Text style={s.result}>{rate ? `${fmt(Math.round(czk))} Kč` : '–'}</Text>
            </View>
            <Text style={ui.muted}>
              {rate
                ? `${rates?.source ?? 'Kurz ČNB'} ${rates?.date ?? ''}: 1 ${currency} = ${fmt(rate)} Kč`
                : rates
                  ? 'ČNB tuto měnu v denním kurzu nevede. Pomůže kurz v bance nebo směnárně.'
                  : 'Načítám kurz ČNB…'}
            </Text>
          </Card>
        ) : null}

        <Card>
          <Label>Počasí {airport ? `· ${airport.city}` : ''}</Label>
          {weather ? (
            <>
              <Text style={[ui.big, { marginTop: 4 }]}>
                {weatherIcon(weather.now.code)} {weather.now.temp} °C
              </Text>
              <Text style={ui.muted}>Teď: {weatherText(weather.now.code)}</Text>
              <View style={s.days}>
                {weather.days.map((d) => (
                  <View key={d.day} style={s.day}>
                    <Text style={ui.muted}>{weekday(d.day)}</Text>
                    <Text style={{ fontSize: 20 }}>{weatherIcon(d.code)}</Text>
                    <Text style={[ui.strong, { fontSize: 14 }]}>{d.max}°</Text>
                    <Text style={ui.muted}>{d.min}°</Text>
                  </View>
                ))}
              </View>
            </>
          ) : (
            <Text style={ui.muted}>Načítám předpověď…</Text>
          )}
        </Card>

        <Card>
          <Label>Zásuvky {g.plug.voltage ? `· ${g.plug.voltage}` : ''}</Label>
          <Text style={s.text}>{g.plug.plugs}</Text>
        </Card>

        <Card>
          <Label>Nouzová čísla</Label>
          <View style={s.sos}>
            {g.emergency.map((e) => (
              <Pressable key={e.number + e.label} onPress={() => Linking.openURL(`tel:${e.number}`)} accessibilityRole="button" accessibilityLabel={`Volat ${e.label} ${e.number}`} style={s.sosBtn}>
                <Text style={s.sosNum}>{e.number}</Text>
                <Text style={s.sosLabel}>{e.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        {g.customs ? (
          <Card>
            <Label>Zvyklosti</Label>
            <Text style={s.text}>{g.customs}</Text>
          </Card>
        ) : null}

        <Card>
          <Label>Vstupní podmínky</Label>
          <Text style={s.text}>{g.entry}</Text>
          <Pressable onPress={() => Linking.openURL(mzvUrl)} accessibilityRole="link" style={{ marginTop: 8, minHeight: 32, justifyContent: 'center' }}>
            <Text style={{ color: colors.navy2, fontWeight: '700' }}>Ověřit aktuální podmínky na stránkách MZV ›</Text>
          </Pressable>
        </Card>
            </>
          }
        />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  calc: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
  input: { width: 110, fontSize: 22, fontWeight: '700', padding: 8, borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, color: colors.text },
  result: { fontSize: 24, fontWeight: '800', color: colors.green, flexShrink: 1 },
  text: { fontSize: 15, lineHeight: 22, marginTop: 6, color: colors.text },
  days: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  day: { alignItems: 'center', gap: 2 },
  sos: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  sosBtn: { flex: 1, minWidth: 90, backgroundColor: colors.redSoft, borderRadius: 12, paddingVertical: 10, alignItems: 'center', minHeight: 64 },
  sosNum: { fontSize: 20, fontWeight: '800', color: colors.redDark },
  sosLabel: { fontSize: 12, fontWeight: '700', color: colors.redDark, textAlign: 'center' },
});

import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { countryInfo } from '@/state/data';
import { colors } from '@/theme';

export default function DestinationScreen() {
  const c = countryInfo.TH;
  const [amount, setAmount] = useState('1000');
  const czk = Math.round((Number(amount.replace(',', '.')) || 0) * c.czkPerUnit);

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <ScreenHeader kicker="Destinace" title={c.name} subtitle={`Bangkok · Krabi · čas +${c.timeOffsetHours} h oproti Praze`} />
      <View style={ui.body}>
        <Card>
          <Label>Měna: {c.currencyName} ({c.currency})</Label>
          <View style={s.calc}>
            <TextInput
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              style={s.input}
              accessibilityLabel={`Částka v ${c.currency}`}
            />
            <Text style={ui.strong}>{c.currency} =</Text>
            <Text style={s.result}>{czk.toLocaleString('cs-CZ')} Kč</Text>
          </View>
          <Text style={ui.muted}>Kurz ČNB (ukázka): 1 {c.currency} = {String(c.czkPerUnit).replace('.', ',')} Kč</Text>
        </Card>

        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Card style={{ flex: 1 }}>
            <Label>Počasí</Label>
            <Text style={[ui.big, { fontSize: 22, marginTop: 4 }]}>32 °C</Text>
            <Text style={ui.muted}>Ukázka, napojí se předpověď</Text>
          </Card>
          <Card style={{ flex: 1 }}>
            <Label>Zásuvky</Label>
            <Text style={[ui.big, { fontSize: 22, marginTop: 4 }]}>{c.voltage}</Text>
            <Text style={ui.muted}>{c.plugs}</Text>
          </Card>
        </View>

        <Card>
          <Label>Nouzová čísla</Label>
          <View style={s.sos}>
            {c.emergency.map((e) => (
              <Pressable
                key={e.number}
                onPress={() => Linking.openURL(`tel:${e.number}`)}
                accessibilityRole="button"
                accessibilityLabel={`Volat ${e.label} ${e.number}`}
                style={s.sosBtn}>
                <Text style={s.sosNum}>{e.number}</Text>
                <Text style={s.sosLabel}>{e.label}</Text>
              </Pressable>
            ))}
          </View>
        </Card>

        <Card>
          <Label>Zvyklosti</Label>
          <Text style={{ fontSize: 15, lineHeight: 22, marginTop: 6, color: colors.text }}>{c.customs}</Text>
        </Card>

        <Card>
          <Label>Vstupní podmínky</Label>
          <Text style={{ fontSize: 15, marginTop: 6, color: colors.text }}>{c.entryRequirement}</Text>
        </Card>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  calc: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 },
  input: { width: 110, fontSize: 22, fontWeight: '700', padding: 8, borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, color: colors.text },
  result: { fontSize: 24, fontWeight: '800', color: colors.green },
  sos: { flexDirection: 'row', gap: 8, marginTop: 10 },
  sosBtn: { flex: 1, backgroundColor: colors.redSoft, borderRadius: 12, paddingVertical: 10, alignItems: 'center', minHeight: 64 },
  sosNum: { fontSize: 20, fontWeight: '800', color: colors.redDark },
  sosLabel: { fontSize: 12, fontWeight: '700', color: colors.redDark, textAlign: 'center' },
});

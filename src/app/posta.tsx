import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Card, ScreenHeader, styles as ui } from '@/components/ui';
import { colors } from '@/theme';

// Ukázka. Skutečné zpracování přeposlaných e-mailů přijde, až bude domluvená adresa.
const mails = [
  { title: 'Potvrzení letenek', result: '2 lety přidány do harmonogramu', state: 'Hotovo' },
  { title: 'Voucher hotel Krabi', result: '1 hotel přidán', state: 'Hotovo' },
  { title: 'Transfery od cestovky', result: 'čeká na potvrzení', state: 'Ke kontrole' },
];

export default function MailScreen() {
  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader title="Přijatá pošta" subtitle="Přeposílejte na: [adresa se domluví]" onBack={() => router.back()} />
      <View style={ui.body}>
        <Card style={{ paddingVertical: 4 }}>
          {mails.map((m, i) => (
            <View key={m.title} style={[ui.row, i === mails.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={ui.strong}>{m.title}</Text>
                <Text style={ui.muted}>{m.result}</Text>
              </View>
              <Text style={{ fontSize: 12, fontWeight: '700', color: m.state === 'Hotovo' ? colors.green : colors.amberDark }}>
                {m.state}
              </Text>
            </View>
          ))}
        </Card>
      </View>
    </ScrollView>
  );
}

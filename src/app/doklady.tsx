import { router } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { Card, ScreenHeader, styles as ui } from '@/components/ui';
import { documentStatus, type DocStatus } from '@/lib/documents';
import { countryInfo } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const statusInfo: Record<DocStatus, { color: string; text: string }> = {
  ok: { color: colors.green, text: 'platný' },
  soon: { color: '#E39B2D', text: 'brzy vyprší' },
  invalidForTrip: { color: colors.red, text: 'na příští cestu nestačí' },
  expired: { color: colors.red, text: 'propadlý' },
};

export default function DocumentsScreen() {
  const { documents, trip } = useStore();
  const today = new Date();
  const months = countryInfo.TH.passportMonthsAfterReturn;

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader title="Doklady" subtitle="Ukládá se jen platnost. Žádné fotky ani skeny." onBack={() => router.back()} />
      <View style={ui.body}>
        <Card style={{ paddingVertical: 4 }}>
          {documents.map((d, i) => {
            const st = statusInfo[documentStatus(d.validUntil, today, trip?.endDate, d.kind === 'Pas' ? months : 0)];
            return (
              <View key={d.id} style={[ui.row, i === documents.length - 1 && { borderBottomWidth: 0 }]}>
                <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: st.color }} />
                <View style={{ flex: 1 }}>
                  <Text style={ui.strong}>{d.kind} · {d.owner}</Text>
                  <Text style={ui.muted}>
                    do {new Date(d.validUntil).toLocaleDateString('cs-CZ')} · {st.text}
                  </Text>
                </View>
              </View>
            );
          })}
        </Card>
        <Text style={ui.muted}>Upozornění přijde nejpozději měsíc před koncem platnosti.</Text>
      </View>
    </ScrollView>
  );
}

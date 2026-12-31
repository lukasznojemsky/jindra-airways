import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { ensurePermission } from '@/lib/notify';
import { isWeb } from '@/lib/platform';
import { travelers } from '@/state/data';
import { useStore } from '@/state/store';
import { goBack } from '@/lib/nav';
import { colors } from '@/theme';

type Planned = { id: string; title: string; when: string };

// V prohlížeči jen vysvětlení, upozornění plánují telefony.
export default isWeb ? WebNotificationScreen : NotificationSettingsScreen;

function WebNotificationScreen() {
  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader title="Upozornění" subtitle="Odlety, check-in, checklist, doklady a léky" onBack={goBack} />
      <View style={ui.body}>
        <Card style={{ gap: 6 }}>
          <Label>Upozornění chodí do telefonů</Label>
          <Text style={s.text}>Co na počítači naplánujete, na to telefony upozorní samy. Stačí na nich aplikaci občas otevřít, ať si změny načte.</Text>
        </Card>
        <WhenCard />
      </View>
    </ScrollView>
  );
}

function WhenCard() {
  return (
        <Card style={{ gap: 6 }}>
          <Label>Kdy přijde upozornění</Label>
          <Text style={s.text}>• den a 3 hodiny před každým odletem</Text>
          <Text style={s.text}>• když se otevře online check-in</Text>
          <Text style={s.text}>• týden před cestou, pokud zbývá něco v checklistu</Text>
          <Text style={s.text}>• měsíc před koncem platnosti dokladu</Text>
          <Text style={s.text}>• na léky podle nastavených časů</Text>
        </Card>
  );
}

function NotificationSettingsScreen() {
  const { me, setMe } = useStore();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [planned, setPlanned] = useState<Planned[]>([]);

  const refresh = async () => {
    const list = await Notifications.getAllScheduledNotificationsAsync().catch(() => []);
    const rows = list.map((n) => {
      const t = n.trigger as any;
      const when =
        t?.type === 'daily' ? `každý den v ${String(t.hour).padStart(2, '0')}:${String(t.minute).padStart(2, '0')}` : t?.value || t?.date ? new Date(t.value ?? t.date).toLocaleString('cs-CZ', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
      return { id: n.identifier, title: `${n.content.title ?? ''} ${n.content.body ?? ''}`.trim(), when };
    });
    setPlanned(rows);
  };

  useEffect(() => {
    ensurePermission()
      .then(setAllowed)
      .catch(() => setAllowed(false));
    const t = setTimeout(refresh, 2500);
    return () => clearTimeout(t);
  }, [me]);

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader title="Upozornění" subtitle="Odlety, check-in, checklist, doklady a léky" onBack={goBack} />
      <View style={ui.body}>
        <Card style={{ gap: 10 }}>
          <Label>Komu patří tento telefon</Label>
          <View style={s.row}>
            {travelers.map((t) => (
              <Pressable key={t} onPress={() => setMe(t)} accessibilityRole="button" accessibilityState={{ selected: me === t }} style={[s.pill, me === t && s.pillOn]}>
                <Text style={[s.pillText, me === t && { color: '#fff' }]}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={ui.muted}>Podle toho se připomínají léky a podepisuje odškrtávání v checklistu.</Text>
        </Card>

        {allowed === false ? (
          <Card style={{ backgroundColor: colors.redSoft }}>
            <Text style={ui.strong}>Upozornění jsou v telefonu vypnutá.</Text>
            <Text style={ui.muted}>Zapněte je v Nastavení telefonu u aplikace (při zkoušení u Expo Go).</Text>
          </Card>
        ) : null}

        <WhenCard />

        <Button
          title="Vyzkoušet upozornění (za 5 vteřin)"
          variant="light"
          onPress={async () => {
            if (!(await ensurePermission())) return setAllowed(false);
            await Notifications.scheduleNotificationAsync({
              content: { title: 'Jindra Airways ✈️', body: 'Takhle bude vypadat upozornění. Šťastnou cestu!' },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5, channelId: 'default' },
            });
          }}
        />

        <Label>Naplánováno v tomto telefonu ({planned.length})</Label>
        <Card style={{ paddingVertical: 4 }}>
          {planned.length === 0 ? <Text style={[ui.muted, { paddingVertical: 12 }]}>Zatím nic.</Text> : null}
          {planned.map((p, i) => (
            <View key={p.id} style={[ui.row, i === planned.length - 1 && { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={[ui.strong, { fontSize: 14 }]}>{p.title}</Text>
                <Text style={ui.muted}>{p.when}</Text>
              </View>
            </View>
          ))}
        </Card>
        <Button title="Obnovit seznam" variant="light" onPress={refresh} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  pill: { minHeight: 44, paddingHorizontal: 18, borderRadius: 12, backgroundColor: colors.bg, justifyContent: 'center' },
  pillOn: { backgroundColor: colors.navy },
  pillText: { fontWeight: '700', color: colors.navy, fontSize: 16 },
  text: { fontSize: 15, color: colors.text, lineHeight: 22 },
});

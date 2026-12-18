import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { IconTick } from '@/components/icons';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { travelers } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

export default function ChecklistScreen() {
  const { checklist, toggleItem, addItem, me, setMe } = useStore();
  const [draft, setDraft] = useState('');
  const done = checklist.filter((i) => i.done).length;
  const categories = [...new Set(checklist.map((i) => i.category))];

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <ScreenHeader
        kicker="Checklist · Thajsko"
        title={`Hotovo ${done} z ${checklist.length}`}
        subtitle="Šablona: Exotika + doporučení pro Thajsko"
      />
      <View style={ui.body}>
        <View style={s.who}>
          <Text style={[ui.muted, { fontWeight: '700' }]}>Odškrtávám jako:</Text>
          {travelers.map((t) => (
            <Pressable
              key={t}
              onPress={() => setMe(t)}
              accessibilityRole="button"
              accessibilityState={{ selected: me === t }}
              style={[s.pill, me === t && s.pillOn]}>
              <Text style={[s.pillText, me === t && { color: '#fff' }]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        {categories.map((cat) => (
          <View key={cat} style={{ gap: 8 }}>
            <Label>{cat}</Label>
            <Card style={{ paddingVertical: 4 }}>
              {checklist
                .filter((i) => i.category === cat)
                .map((item, idx, arr) => (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleItem(item.id)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: item.done }}
                    style={[ui.row, idx === arr.length - 1 && { borderBottomWidth: 0 }, { minHeight: 56 }]}>
                    <View style={[s.box, item.done && s.boxOn]}>{item.done ? <IconTick /> : null}</View>
                    <View style={{ flex: 1 }}>
                      <Text style={[ui.strong, { fontWeight: '600' }]}>{item.text}</Text>
                      <Text style={ui.muted}>{item.done ? `Odškrtl(a): ${item.doneBy}` : 'Zatím nesbaleno'}</Text>
                    </View>
                  </Pressable>
                ))}
            </Card>
          </View>
        ))}

        <Card style={{ gap: 8 }}>
          <Label>Nová položka</Label>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder="Např. nabíječka na telefon"
            style={s.input}
            accessibilityLabel="Nová položka checklistu"
          />
          <Button
            title="+ Přidat položku"
            onPress={() => {
              if (draft.trim()) addItem(draft.trim());
              setDraft('');
            }}
          />
        </Card>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.navy },
  pillText: { fontWeight: '700', color: colors.navy },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green, borderColor: colors.green },
  input: { borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, padding: 12, fontSize: 16, color: colors.text },
});

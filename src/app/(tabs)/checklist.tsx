import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring } from 'react-native-reanimated';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { confirmDelete } from '@/components/form';
import { IconTick } from '@/components/icons';
import { Columns, DeleteCross, deleteHint } from '@/components/layout';
import { isWeb } from '@/lib/platform';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { countryName } from '@/lib/places';
import { travelers, type ChecklistItem } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

// Políčko při odškrtnutí krátce poskočí.
function CheckBox({ done }: { done: boolean }) {
  const scale = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    scale.value = withSequence(withSpring(1.25, { damping: 8, stiffness: 400 }), withSpring(1, { damping: 10 }));
  }, [done, scale]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={[s.box, done && s.boxOn, style]}>{done ? <IconTick /> : null}</Animated.View>;
}

function Items({ items }: { items: ChecklistItem[] }) {
  const { toggleItem: toggle, deleteItem } = useStore();
  const toggleItem = (id: string) => {
    const item = items.find((i) => i.id === id);
    const allDoneAfter = !!item && !item.done && items.every((i) => i.done || i.id === id);
    (allDoneAfter ? Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success) : Haptics.selectionAsync()).catch(() => {});
    toggle(id);
  };
  const categories = [...new Set(items.map((i) => i.category))];
  return (
    <>
      {categories.map((cat) => (
        <View key={cat} style={{ gap: 8 }}>
          <Label>{cat}</Label>
          <Card style={{ paddingVertical: 4 }}>
            {items
              .filter((i) => i.category === cat)
              .map((item, idx, arr) => (
                <Pressable
                  key={item.id}
                  onPress={() => toggleItem(item.id)}
                  onLongPress={() => confirmDelete(item.text, () => deleteItem(item.id))}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: item.done }}
                  accessibilityHint="Podržením smažete"
                  style={[ui.row, idx === arr.length - 1 && { borderBottomWidth: 0 }, { minHeight: 56 }]}>
                  <CheckBox done={item.done} />
                  <View style={{ flex: 1 }}>
                    <Text style={[ui.strong, { fontWeight: '600' }, item.done && { color: colors.muted }]}>{item.text}</Text>
                    <Text style={ui.muted}>{item.done ? `Odškrtl(a): ${item.doneBy ?? ''}` : 'Zatím nehotovo'}</Text>
                  </View>
                  <DeleteCross what={item.text} onPress={() => confirmDelete(item.text, () => deleteItem(item.id))} />
                </Pressable>
              ))}
          </Card>
        </View>
      ))}
    </>
  );
}

export default function ChecklistScreen() {
  const { checklist, addItem, me, setMe, trip, resetHome } = useStore();
  const [draft, setDraft] = useState('');
  const [target, setTarget] = useState<'trip' | 'home'>('trip');
  const tripItems = checklist.filter((i) => i.tripId !== null);
  const homeItems = checklist.filter((i) => i.tripId === null);
  const done = checklist.filter((i) => i.done).length;
  const homeDone = homeItems.filter((i) => i.done).length;

  const add = () => {
    const home = !trip || target === 'home';
    if (draft.trim()) addItem(draft.trim(), home ? 'Domov' : 'Ostatní', home);
    setDraft('');
  };

  return (
    <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
      <ScreenHeader
        kicker={trip ? `Checklist · ${countryName(trip.countryCode)}` : 'Checklist'}
        title={`Hotovo ${done} z ${checklist.length}`}
        subtitle={trip?.tripType ? `Připraveno pro typ: ${trip.tripType}` : undefined}
      />
      <View style={ui.body}>
        <View style={s.who}>
          <Text style={[ui.muted, { fontWeight: '700' }]}>Odškrtávám jako:</Text>
          {travelers.map((t) => (
            <Pressable key={t} onPress={() => setMe(t)} accessibilityRole="button" accessibilityState={{ selected: me === t }} style={[s.pill, me === t && s.pillOn]}>
              <Text style={[s.pillText, me === t && { color: '#fff' }]}>{t}</Text>
            </Pressable>
          ))}
        </View>

        <Columns
          left={
            <>
        {trip ? <Items items={tripItems} /> : <Text style={ui.muted}>Checklist na cestu se připraví po založení cesty.</Text>}

            </>
          }
          right={
            <>
        <View style={s.homeHead}>
          <Text style={s.homeTitle}>🏠 Domov před odjezdem</Text>
          <Text style={ui.muted}>
            {homeDone} z {homeItems.length}
          </Text>
        </View>
        <Items items={homeItems} />
        {homeDone > 0 ? <Button title="Zrušit odškrtnutí domova" variant="light" onPress={resetHome} /> : null}

        <Card style={{ gap: 10 }}>
          <Label>Nová položka</Label>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={isWeb ? add : undefined} placeholder="Např. nabíječka na telefon" placeholderTextColor={colors.muted} style={s.input} accessibilityLabel="Nová položka checklistu" />
          <View style={s.who}>
            {(trip ? (['trip', 'home'] as const) : (['home'] as const)).map((t) => (
              <Pressable key={t} onPress={() => setTarget(t)} accessibilityRole="button" style={[s.pill, (target === t || !trip) && s.pillOn, { borderWidth: 2, borderColor: colors.line }]}>
                <Text style={[s.pillText, (target === t || !trip) && { color: '#fff' }]}>{t === 'trip' ? 'Na cestu' : 'Domov'}</Text>
              </Pressable>
            ))}
          </View>
          <Button
            title="+ Přidat položku"
            onPress={add}
          />
        </Card>
        <Text style={[ui.muted, { textAlign: 'center' }]}>{deleteHint('Položku')} Změny uvidí hned i {isWeb ? 'telefony' : 'druhý telefon'}.</Text>
            </>
          }
        />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  who: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  pill: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center' },
  pillOn: { backgroundColor: colors.navy },
  pillText: { fontWeight: '700', color: colors.navy },
  box: { width: 26, height: 26, borderRadius: 8, borderWidth: 2, borderColor: colors.lineStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.green, borderColor: colors.green },
  input: { borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, padding: 12, fontSize: 16, color: colors.text },
  homeHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 12 },
  homeTitle: { fontSize: 20, fontWeight: '800', color: colors.text },
});

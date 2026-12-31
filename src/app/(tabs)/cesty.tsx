import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { EmptyTrip } from '@/components/empty-trip';
import { confirmDelete } from '@/components/form';
import { Columns, DeleteCross, deleteHint } from '@/components/layout';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { dateRange, nights } from '@/lib/format';
import { flag } from '@/lib/places';
import { isoDay } from '@/lib/time';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const dayLabel = (iso: string) =>
  new Date(iso + 'T12:00:00Z').toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric', timeZone: 'UTC' });

const kindIcon: Record<string, string> = { flight: '✈️', hotel: '🏨', transfer: '🚐', excursion: '🗺️', other: '📌' };

export default function TripScreen() {
  const { trip, trips, selectTrip, confirmScheduleItem, deleteScheduleItem, deleteTrip } = useStore();
  const today = isoDay(new Date());
  const others = trips.filter((t) => t.id !== trip?.id);

  const tripList = (
    <View style={{ gap: 8 }}>
      {others.length ? <Label>Další cesty</Label> : null}
      {others.map((t) => (
        <Pressable key={t.id} onPress={() => selectTrip(t.id)} accessibilityRole="button">
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12, opacity: t.endDate < today ? 0.7 : 1 }}>
            <Text style={{ fontSize: 26 }}>{flag(t.countryCode)}</Text>
            <View style={{ flex: 1 }}>
              <Text style={ui.strong}>{t.name}</Text>
              <Text style={ui.muted}>
                {dateRange(t.startDate, t.endDate)}
                {t.endDate < today ? ' · proběhlá' : ''}
              </Text>
            </View>
            <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text>
          </Card>
        </Pressable>
      ))}
      <Button title="+ Naplánovat novou cestu" variant="outline" onPress={() => router.push('/nova-cesta')} />
    </View>
  );

  if (!trip) {
    return (
      <ScrollView style={ui.screen}>
        <ScreenHeader kicker="Cesty" title="Harmonogram" />
        <View style={ui.body}>
          <EmptyTrip />
          {tripList}
        </View>
      </ScrollView>
    );
  }
  const days = [...new Set(trip.schedule.map((s) => s.day))].sort();

  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader
        kicker={`Harmonogram cesty ${flag(trip.countryCode)}`}
        title={trip.name}
        subtitle={`${dateRange(trip.startDate, trip.endDate)} · ${nights(trip.startDate, trip.endDate)} nocí`}
      />
      <View style={ui.body}>
        <Columns
          left={
            <>
        {days.length === 0 ? (
          <Card>
            <Text style={ui.strong}>Harmonogram je zatím prázdný</Text>
            <Text style={ui.muted}>Přidejte lety, hotel a transfery. Ke každému letu přijde upozornění den předem, 3 hodiny předem a při otevření check-inu.</Text>
          </Card>
        ) : null}
        {days.map((day) => (
          <View key={day} style={{ gap: 12 }}>
            <Label>{dayLabel(day)}</Label>
            {trip.schedule
              .filter((s) => s.day === day)
              .map((item) =>
                item.needsReview ? (
                  <Card key={item.id} style={{ backgroundColor: colors.amberSoft, gap: 8 }}>
                    <Label color={colors.amberDark}>Ke kontrole</Label>
                    <Text style={ui.strong}>{item.time} · {item.title}</Text>
                    <Text style={ui.muted}>{item.detail}</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Button title="Potvrdit" onPress={() => confirmScheduleItem(item.id)} style={{ flex: 1 }} />
                      <Button title="Smazat" variant="light" onPress={() => confirmDelete(item.title, () => deleteScheduleItem(item.id))} />
                    </View>
                  </Card>
                ) : (
                  <Pressable
                    key={item.id}
                    onLongPress={() => confirmDelete(item.title, () => deleteScheduleItem(item.id))}
                    accessibilityHint="Podržením smažete">
                    <Card style={{ flexDirection: 'row', gap: 12 }}>
                      <Text style={[ui.strong, { width: 48 }]}>{item.time}</Text>
                      <View style={{ flex: 1 }}>
                        <Text style={ui.strong}>
                          {kindIcon[item.kind]} {item.title}
                        </Text>
                        {item.detail ? <Text style={ui.muted}>{item.detail}</Text> : null}
                      </View>
                      <DeleteCross what={item.title} onPress={() => confirmDelete(item.title, () => deleteScheduleItem(item.id))} />
                    </Card>
                  </Pressable>
                ),
              )}
          </View>
        ))}
            </>
          }
          right={
            <>
        <Button title="📷 Přečíst rezervaci z fotky nebo PDF" onPress={() => router.push('/rezervace')} />
        <Button title="+ Přidat let, hotel nebo výlet ručně" variant="outline" onPress={() => router.push({ pathname: '/nova-polozka', params: { tripId: trip.id } })} />
        <Text style={[ui.muted, { textAlign: 'center' }]}>{deleteHint('Položku')} Časy jsou vždy místní.</Text>
        {tripList}
        <Button title="Smazat tuto cestu" variant="light" onPress={() => confirmDelete(`cestu ${trip.name} i s harmonogramem a checklistem`, () => deleteTrip(trip.id))} />
            </>
          }
        />
      </View>
    </ScrollView>
  );
}

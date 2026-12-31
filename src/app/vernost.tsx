import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { showDialog } from '@/components/dialog';
import { AirportField, Field, confirmDelete } from '@/components/form';
import { Columns, DeleteCross, deleteHint } from '@/components/layout';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { loyaltyFor } from '@/lib/geo';
import { badgesFor, distanceKm, historyStats } from '@/lib/history';
import { countryName, flag, getAirport } from '@/lib/places';
import { useStore } from '@/state/store';
import { goBack } from '@/lib/nav';
import { colors } from '@/theme';

const km = (n: number) => `${n.toLocaleString('cs-CZ')} km`;

export default function LoyaltyScreen() {
  const { flights, addFlight, deleteFlight, importTripFlights } = useStore();
  const stats = historyStats(flights);
  const l = loyaltyFor(stats.totalKm);
  const badges = badgesFor(stats);
  const [adding, setAdding] = useState(false);
  const [from, setFrom] = useState<string | undefined>('PRG');
  const [to, setTo] = useState<string | undefined>();
  const [year, setYear] = useState('');
  const [showAll, setShowAll] = useState(false);
  const preview = from && to ? distanceKm(from, to) : 0;

  const save = async () => {
    if (!from || !to) return;
    const y = Number(year);
    await addFlight(from, to, y >= 1950 && y <= 2100 ? y : null);
    // Další let často začíná tam, kde předchozí skončil.
    setFrom(to);
    setTo(undefined);
  };

  const sorted = [...flights].sort((a, b) => (b.year ?? 0) - (a.year ?? 0));
  const list = showAll ? sorted : sorted.slice(0, 8);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
        <ScreenHeader kicker="Věrnostní program Jindra Airways" title={l.level.name} subtitle={`${km(stats.totalKm)} nalétáno spolu`} background={colors.navy2} onBack={goBack} />
        <View style={ui.body}>
          <Columns
            left={
              <>
          {l.next ? (
            <Card>
              <Label>Další úroveň: {l.next.name}</Label>
              <View style={s.track}>
                <View style={[s.fill, { width: `${Math.round(l.progress * 100)}%` }]} />
              </View>
              <Text style={ui.muted}>Zbývá {km(l.kmToNext)}</Text>
            </Card>
          ) : null}

          <View style={s.stats}>
            <Card style={s.stat}>
              <Text style={s.statNum}>{stats.flights}</Text>
              <Text style={ui.muted}>letů</Text>
            </Card>
            <Card style={s.stat}>
              <Text style={s.statNum}>{stats.countries.length}</Text>
              <Text style={ui.muted}>zemí</Text>
            </Card>
            <Card style={s.stat}>
              <Text style={s.statNum}>{stats.continents.length}</Text>
              <Text style={ui.muted}>kontinentů</Text>
            </Card>
          </View>
          {stats.longest ? (
            <Text style={ui.muted}>
              Nejdelší let: {getAirport(stats.longest.from)?.city} → {getAirport(stats.longest.to)?.city}, {km(stats.longest.km)}
            </Text>
          ) : null}

          <Label>Odznaky</Label>
          <View style={s.badges}>
            {badges.map((b) => (
              <Pressable key={b.title} style={s.badgeWrap} onPress={() => showDialog(b.title, b.detail)} accessibilityRole="button">
                <Card style={s.badge}>
                  <View style={[s.medal, { backgroundColor: b.earned ? colors.gold : colors.line }]}>
                    <Text style={{ fontWeight: '800', fontSize: 18, color: b.earned ? colors.navy : colors.muted }}>{b.earned ? '★' : '?'}</Text>
                  </View>
                  <Text style={[s.badgeText, !b.earned && { color: colors.muted }]}>{b.title}</Text>
                </Card>
              </Pressable>
            ))}
          </View>

          {stats.countries.length ? (
            <>
              <Label>Razítka v pasu</Label>
              <Card style={s.stamps}>
                {stats.countries.map((c) => (
                  <View key={c} style={s.stamp}>
                    <Text style={{ fontSize: 28 }}>{flag(c)}</Text>
                    <Text style={s.stampText} numberOfLines={1}>
                      {countryName(c)}
                    </Text>
                  </View>
                ))}
              </Card>
            </>
          ) : null}

          {stats.byYear.length ? (
            <>
              <Label>Roční vysvědčení</Label>
              <Card style={{ paddingVertical: 4 }}>
                {stats.byYear.map((y, i) => (
                  <View key={y.year} style={[ui.row, i === stats.byYear.length - 1 && { borderBottomWidth: 0 }]}>
                    <Text style={[ui.strong, { width: 52 }]}>{y.year}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={ui.strong}>
                        {km(y.km)} · {y.flights} {y.flights === 1 ? 'let' : y.flights < 5 ? 'lety' : 'letů'}
                      </Text>
                      <Text style={ui.muted}>{y.countries.map(flag).join(' ')}</Text>
                    </View>
                  </View>
                ))}
              </Card>
            </>
          ) : null}

              </>
            }
            right={
              <>
          <Label>Zapsané lety</Label>
          {adding ? (
            <Card style={{ gap: 12 }}>
              <AirportField label="Odkud" value={from} onChange={setFrom} />
              <AirportField label="Kam" value={to} onChange={setTo} />
              <Field label="Rok (nepovinné)" value={year} onChangeText={setYear} keyboardType="number-pad" maxLength={4} placeholder="Např. 2015" />
              {preview ? <Text style={ui.strong}>Vzdušnou čarou {km(preview)}</Text> : null}
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button title="Uložit let" onPress={from && to ? save : undefined} style={[{ flex: 1 }, !(from && to) && { opacity: 0.4 }]} />
                <Button title="Hotovo" variant="light" onPress={() => setAdding(false)} />
              </View>
            </Card>
          ) : (
            <Button title="+ Přidat let z historie (odkud, kam)" onPress={() => setAdding(true)} />
          )}
          <Button
            title="Doplnit lety z proběhlých cest"
            variant="light"
            onPress={async () => {
              const n = await importTripFlights();
              showDialog('Historie letů', n ? `Přidáno letů: ${n}` : 'Všechny lety z proběhlých cest už jsou zapsané.');
            }}
          />
          {list.length ? (
            <Card style={{ paddingVertical: 4 }}>
              {list.map((f, i) => (
                <Pressable key={f.id} onLongPress={() => confirmDelete(`let ${f.from} → ${f.to}`, () => deleteFlight(f.id))} style={[ui.row, i === list.length - 1 && { borderBottomWidth: 0 }]}>
                  <Text style={[ui.muted, { width: 44 }]}>{f.year ?? ''}</Text>
                  <Text style={[ui.strong, { flex: 1 }]}>
                    {getAirport(f.from)?.city ?? f.from} → {getAirport(f.to)?.city ?? f.to}
                  </Text>
                  <Text style={ui.muted}>{km(f.km)}</Text>
                  <DeleteCross what={`let ${f.from} → ${f.to}`} onPress={() => confirmDelete(`let ${f.from} → ${f.to}`, () => deleteFlight(f.id))} />
                </Pressable>
              ))}
            </Card>
          ) : null}
          {sorted.length > 8 ? <Button title={showAll ? 'Ukázat méně' : `Ukázat všech ${sorted.length} letů`} variant="light" onPress={() => setShowAll(!showAll)} /> : null}
          <Text style={[ui.muted, { textAlign: 'center' }]}>Kilometry se počítají vzdušnou čarou. {deleteHint('Let')}</Text>
              </>
            }
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  track: { height: 8, backgroundColor: colors.line, borderRadius: 4, marginVertical: 8 },
  fill: { height: 8, backgroundColor: colors.gold, borderRadius: 4 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  statNum: { fontSize: 26, fontWeight: '800', color: colors.text },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badgeWrap: { width: '31%' },
  badge: { alignItems: 'center', paddingVertical: 12, paddingHorizontal: 6 },
  medal: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  badgeText: { fontSize: 12, fontWeight: '700', marginTop: 6, textAlign: 'center', color: colors.text },
  stamps: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stamp: { width: '22%', alignItems: 'center' },
  stampText: { fontSize: 11, color: colors.muted, textAlign: 'center' },
});

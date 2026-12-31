import { router, usePathname, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { travelers } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';
import { IconCheck, IconDeck, IconGlobe, IconMore, IconTrips, LogoMark } from './icons';

// Postranní menu na počítači. Nahrazuje spodní lištu i obrazovku "Více" z telefonu.

const main = [
  { href: '/', title: 'Palubní deska', Icon: IconDeck },
  { href: '/cesty', title: 'Cesty', Icon: IconTrips },
  { href: '/checklist', title: 'Checklist', Icon: IconCheck },
  { href: '/destinace', title: 'Destinace', Icon: IconGlobe },
];
const service = [
  { href: '/rezervace', title: 'Přečíst rezervaci' },
  { href: '/nova-cesta', title: 'Nová cesta' },
  { href: '/vernost', title: 'Věrnostní program' },
  { href: '/doklady', title: 'Doklady' },
  { href: '/kontakty', title: 'Kontakty' },
  { href: '/leky', title: 'Léky' },
  { href: '/posta', title: 'Přijatá pošta' },
  { href: '/upozorneni', title: 'Upozornění' },
];

function Item({ href, title, Icon }: { href: string; title: string; Icon?: typeof IconMore }) {
  const active = usePathname() === href;
  const color = active ? colors.navy : '#fff';
  return (
    <Pressable
      onPress={() => router.navigate(href as Href)}
      accessibilityRole="link"
      aria-current={active ? 'page' : undefined}
      style={({ hovered }: any) => [s.item, hovered && { backgroundColor: colors.navy2 }, active && { backgroundColor: colors.gold }]}>
      {Icon ? <Icon color={color} size={22} /> : null}
      <Text style={[s.itemText, { color }, !Icon && { fontSize: 15, fontWeight: '600' }]}>{title}</Text>
    </Pressable>
  );
}

export function Sidebar() {
  const { live, me, setMe, signOut } = useStore();
  return (
    <View style={s.bar} role="navigation" aria-label="Hlavní menu">
      <ScrollView contentContainerStyle={s.inner}>
        <View style={s.brand}>
          <LogoMark size={40} />
          <View>
            <Text style={s.brandText}>JINDRA AIRWAYS</Text>
            <Text style={s.tagline}>MALÁ VELKÁ CESTOVKA</Text>
          </View>
        </View>
        {main.map((i) => (
          <Item key={i.href} {...i} />
        ))}
        <Text style={s.section}>Palubní servis</Text>
        {service.map((i) => (
          <Item key={i.href} {...i} />
        ))}
      </ScrollView>
      <View style={s.foot}>
        <Text style={s.footLabel}>U počítače je</Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {travelers.map((t) => (
            <Pressable key={t} onPress={() => setMe(t)} accessibilityRole="button" accessibilityState={{ selected: me === t }} style={[s.who, me === t && { backgroundColor: '#fff' }]}>
              <Text style={{ fontWeight: '700', color: me === t ? colors.navy : '#fff' }}>{t}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => router.navigate('/pomoc')} accessibilityRole="button" style={s.help}>
          <Text style={{ color: '#fff', fontWeight: '800', fontSize: 15 }}>POMOC</Text>
        </Pressable>
        {live ? (
          <Pressable onPress={signOut} accessibilityRole="button" style={{ minHeight: 32, justifyContent: 'center', alignItems: 'center' }}>
            <Text style={{ color: colors.onNavyMuted, fontSize: 14 }}>Odhlásit se</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  bar: { width: 264, backgroundColor: colors.navy },
  inner: { padding: 16, gap: 2 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 4, paddingTop: 8, paddingBottom: 20 },
  brandText: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 1 },
  tagline: { color: colors.gold, fontSize: 10, fontWeight: '800', letterSpacing: 1.2, marginTop: 2 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40, borderRadius: 10, paddingHorizontal: 12 },
  itemText: { fontSize: 16, fontWeight: '700' },
  section: { color: colors.onNavyMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginTop: 16, marginBottom: 4, paddingHorizontal: 12 },
  foot: { padding: 16, gap: 10, borderTopWidth: 1, borderTopColor: colors.navy2 },
  footLabel: { color: colors.onNavyMuted, fontSize: 13 },
  who: { flex: 1, minHeight: 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.navy2 },
  help: { minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.red },
});

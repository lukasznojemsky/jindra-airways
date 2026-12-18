import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Button, Card, ScreenHeader, styles as ui } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

const links: { title: string; href?: Href; note?: string }[] = [
  { title: 'Věrnostní program a odznaky', href: '/vernost' },
  { title: 'Doklady', href: '/doklady' },
  { title: 'Přečíst rezervaci z fotky nebo PDF', href: '/rezervace' },
  { title: 'Přijatá pošta (rezervace)', href: '/posta' },
  { title: 'Kontakty', href: '/kontakty' },
  { title: 'Léky a připomínky', href: '/leky' },
  { title: 'Upozornění a čí je telefon', href: '/upozorneni' },
  { title: 'Naplánovat novou cestu', href: '/nova-cesta' },
];

export default function MoreScreen() {
  const { live, signOut } = useStore();
  return (
    <ScrollView style={ui.screen}>
      <ScreenHeader kicker="Více" title="Palubní servis" />
      <View style={ui.body}>
        <Card style={{ paddingVertical: 4 }}>
          {links.map((l, i) => (
            <Pressable
              key={l.title}
              disabled={!l.href}
              onPress={() => l.href && router.push(l.href)}
              accessibilityRole="button"
              style={[ui.row, { minHeight: 56 }, i === links.length - 1 && { borderBottomWidth: 0 }]}>
              <Text style={[ui.strong, { flex: 1, fontSize: 16, color: l.href ? colors.text : colors.muted }]}>{l.title}</Text>
              {l.note ? <Text style={ui.muted}>{l.note}</Text> : <Text style={{ color: colors.muted, fontSize: 20 }}>›</Text>}
            </Pressable>
          ))}
        </Card>
        {live ? <Button title="Odhlásit se" variant="light" onPress={signOut} /> : null}
      </View>
    </ScrollView>
  );
}

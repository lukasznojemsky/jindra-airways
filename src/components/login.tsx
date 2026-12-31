import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogoMark } from '@/components/icons';
import { Button, Card, Label } from '@/components/ui';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

// Obrazovka „Odbavení“: přihlášení do společného účtu. Stačí jednou na každém telefonu.
export function LoginScreen() {
  const insets = useSafeAreaInsets();
  const { signIn } = useStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    setError(await signIn(email.trim(), password));
    setBusy(false);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={[s.screen, { paddingTop: insets.top + 48 }]}>
      <View style={s.brand}>
        <LogoMark size={72} />
        <Text style={s.title}>JINDRA AIRWAYS</Text>
        <Text style={s.tagline}>MALÁ VELKÁ CESTOVKA</Text>
      </View>
      <Card style={{ gap: 10, width: '100%', maxWidth: 440, alignSelf: 'center' }}>
        <Text style={s.heading}>Odbavení</Text>
        <Label>E-mail</Label>
        <TextInput
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          style={s.input}
          accessibilityLabel="E-mail"
        />
        <Label>Heslo</Label>
        <TextInput
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="password"
          style={s.input}
          accessibilityLabel="Heslo"
          onSubmitEditing={submit}
        />
        {error ? <Text style={s.error}>{error}</Text> : null}
        {busy ? <ActivityIndicator color={colors.navy} /> : <Button title="Nastoupit na palubu" onPress={submit} />}
      </Card>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.navy, paddingHorizontal: 20, gap: 32 },
  brand: { alignItems: 'center', gap: 8 },
  title: { color: '#fff', fontSize: 26, fontWeight: '800', letterSpacing: 1.5, marginTop: 8 },
  tagline: { color: colors.gold, fontSize: 12, fontWeight: '800', letterSpacing: 2 },
  heading: { fontSize: 22, fontWeight: '800', color: colors.text },
  input: { borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, padding: 12, fontSize: 17, color: colors.text },
  error: { color: colors.redDark, fontWeight: '700' },
});

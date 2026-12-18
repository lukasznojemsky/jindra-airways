import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Chips, Field, confirmDelete } from '@/components/form';
import { Button, Card, Label, ScreenHeader, styles as ui } from '@/components/ui';
import { contactRoles, type Contact } from '@/state/data';
import { useStore } from '@/state/store';
import { colors } from '@/theme';

type Draft = Omit<Contact, 'id'> & { id?: string };

export default function ContactsScreen() {
  const { contacts, saveContact, deleteContact } = useStore();
  const [draft, setDraft] = useState<Draft | null>(null);
  const roles = contactRoles.filter((r) => contacts.some((c) => c.role === r));

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={ui.screen} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Kontakty" subtitle="Cestovka, pojišťovna, ambasáda…" onBack={() => router.back()} />
        <View style={ui.body}>
          {roles.map((role) => (
            <View key={role} style={{ gap: 8 }}>
              <Label>{role}</Label>
              {contacts
                .filter((c) => c.role === role)
                .map((c) => (
                  <Card key={c.id} style={{ gap: 8 }}>
                    <Pressable onPress={() => setDraft({ ...c })} accessibilityRole="button" accessibilityHint="Ťukněte pro úpravu">
                      <Text style={ui.strong}>{c.name}</Text>
                      {c.note ? <Text style={ui.muted}>{c.note}</Text> : null}
                    </Pressable>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      {c.phone ? <Button title={`Volat ${c.phone}`} style={{ flex: 1 }} onPress={() => Linking.openURL(`tel:${c.phone!.replace(/\s/g, '')}`)} /> : null}
                      {c.email ? <Button title="E-mail" variant="light" onPress={() => Linking.openURL(`mailto:${c.email}`)} /> : null}
                    </View>
                  </Card>
                ))}
            </View>
          ))}
          {contacts.length === 0 && !draft ? (
            <Card>
              <Text style={ui.muted}>Uložte si čísla na cestovku, pojišťovnu (asistenční služba) a českou ambasádu v zemi, kam letíte.</Text>
            </Card>
          ) : null}

          {draft ? (
            <Card style={{ gap: 14 }}>
              <Chips label="Druh" value={draft.role} onChange={(role) => setDraft({ ...draft, role })} options={contactRoles.map((r) => ({ value: r, label: r }))} />
              <Field label="Název" value={draft.name} onChangeText={(name) => setDraft({ ...draft, name })} placeholder="Např. asistenční služba pojišťovny" />
              <Field label="Telefon" value={draft.phone ?? ''} onChangeText={(phone) => setDraft({ ...draft, phone })} keyboardType="phone-pad" placeholder="+420 …" />
              <Field label="E-mail" value={draft.email ?? ''} onChangeText={(email) => setDraft({ ...draft, email })} keyboardType="email-address" autoCapitalize="none" />
              <Field label="Poznámka" value={draft.note ?? ''} onChangeText={(note) => setDraft({ ...draft, note })} placeholder="Např. číslo smlouvy nebo jméno delegáta" />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button
                  title="Uložit"
                  style={[{ flex: 1 }, !draft.name.trim() && { opacity: 0.4 }]}
                  onPress={
                    draft.name.trim()
                      ? async () => {
                          await saveContact({ ...draft, name: draft.name.trim() });
                          setDraft(null);
                        }
                      : undefined
                  }
                />
                <Button title="Zrušit" variant="light" onPress={() => setDraft(null)} />
              </View>
              {draft.id ? (
                <Button
                  title="Smazat kontakt"
                  variant="light"
                  onPress={() =>
                    confirmDelete(draft.name, () => {
                      deleteContact(draft.id!);
                      setDraft(null);
                    })
                  }
                />
              ) : null}
            </Card>
          ) : (
            <Button title="+ Přidat kontakt" onPress={() => setDraft({ name: '', role: 'Cestovka' })} />
          )}
          <Text style={[ui.muted, { color: colors.muted }]}>Kontakty vidí oba telefony.</Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

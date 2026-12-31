import { useEffect, useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, View, type AlertButton } from 'react-native';
import { isWeb } from '@/lib/platform';
import { colors, radius } from '@/theme';

// Dialogy: v telefonu systémové okno, v prohlížeči vlastní (Alert z React Native tam nic neudělá).

type Dialog = { title: string; message?: string; buttons: AlertButton[] };
let show: ((d: Dialog) => void) | null = null;

export function showDialog(title: string, message?: string, buttons: AlertButton[] = [{ text: 'OK' }]) {
  if (isWeb) show?.({ title, message, buttons });
  else Alert.alert(title, message, buttons);
}

export function DialogHost() {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  useEffect(() => {
    show = setDialog;
    return () => {
      show = null;
    };
  }, []);
  if (!isWeb || !dialog) return null;

  const close = (b?: AlertButton) => {
    setDialog(null);
    b?.onPress?.();
  };
  const cancel = () => close(dialog.buttons.find((b) => b.style === 'cancel'));
  return (
    <Modal visible transparent animationType="fade" onRequestClose={cancel}>
      <Pressable style={s.back} onPress={cancel} accessible={false} tabIndex={-1}>
        {/* Kliknutí dovnitř okna ho nezavře. */}
        <Pressable style={s.box} accessible={false} tabIndex={-1} onPress={() => {}}>
          <Text style={s.title}>{dialog.title}</Text>
          {dialog.message ? <Text style={s.message}>{dialog.message}</Text> : null}
          <View style={s.buttons}>
            {dialog.buttons.map((b) => {
              const main = b.style !== 'cancel';
              return (
                <Pressable
                  key={b.text}
                  onPress={() => close(b)}
                  accessibilityRole="button"
                  style={[s.button, main && { backgroundColor: b.style === 'destructive' ? colors.red : colors.navy }]}>
                  <Text style={[s.buttonText, main && { color: '#fff' }]}>{b.text}</Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const s = StyleSheet.create({
  back: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: 'rgba(11,37,69,0.45)' },
  box: { width: '100%', maxWidth: 420, backgroundColor: colors.card, borderRadius: radius.card, padding: 24, gap: 8, cursor: 'auto' },
  title: { fontSize: 20, fontWeight: '800', color: colors.text },
  message: { fontSize: 15, lineHeight: 22, color: colors.muted },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 12 },
  button: { minHeight: 44, paddingHorizontal: 18, borderRadius: radius.button, justifyContent: 'center', backgroundColor: colors.bg },
  buttonText: { fontWeight: '700', fontSize: 15, color: colors.navy },
});

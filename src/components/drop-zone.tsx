import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { chooseFile } from '@/lib/pick-file';
import { colors, radius } from '@/theme';
import { Button, styles as ui } from './ui';

/** Přetažení souboru myší nebo výběr z počítače. Používá se jen v prohlížeči. */
export function DropZone({ onFile }: { onFile: (f: File) => void }) {
  const ref = useRef<any>(null);
  const handler = useRef(onFile);
  const [over, setOver] = useState(false);
  useEffect(() => {
    handler.current = onFile;
  });

  useEffect(() => {
    const el = ref.current as HTMLElement | null;
    if (!el) return;
    const inside = (e: DragEvent) => el.contains(e.target as Node);
    // Posloucháme celé okno: soubor upuštěný vedle by jinak prohlížeč otevřel místo aplikace.
    const move = (e: DragEvent) => {
      e.preventDefault();
      setOver(inside(e));
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      const file = e.dataTransfer?.files[0];
      if (file && inside(e)) handler.current(file);
    };
    const leave = (e: DragEvent) => !e.relatedTarget && setOver(false);
    window.addEventListener('dragover', move);
    window.addEventListener('drop', drop);
    window.addEventListener('dragleave', leave);
    return () => {
      window.removeEventListener('dragover', move);
      window.removeEventListener('drop', drop);
      window.removeEventListener('dragleave', leave);
    };
  }, []);

  return (
    <View ref={ref} style={[s.zone, over && s.over]}>
      <Text style={{ fontSize: 40 }}>📄</Text>
      <Text style={[ui.strong, { fontSize: 18, textAlign: 'center' }]}>{over ? 'Pusťte soubor sem' : 'Přetáhněte sem rezervaci'}</Text>
      <Text style={[ui.muted, { textAlign: 'center' }]}>PDF od cestovky, nebo fotka (JPG, PNG)</Text>
      <Button
        title="Vybrat soubor z počítače"
        onPress={async () => {
          const f = await chooseFile();
          if (f) onFile(f);
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  zone: { alignItems: 'center', gap: 10, padding: 32, borderRadius: radius.card, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.lineStrong, backgroundColor: colors.card },
  over: { borderColor: colors.gold, backgroundColor: colors.amberSoft },
});

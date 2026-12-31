import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { createElement, useState, type ChangeEvent } from 'react';
import { Modal, Platform, Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { airportLabel, getAirport, searchAirports } from '@/lib/places';
import { isWeb } from '@/lib/platform';
import { czDate, isoDay } from '@/lib/time';
import { colors } from '@/theme';
import { showDialog } from './dialog';
import { Button, Label } from './ui';

// Ovládací prvky formulářů: velké, čitelné, s českými popisky.

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput placeholderTextColor={colors.muted} style={f.input} accessibilityLabel={label} {...props} />
    </View>
  );
}

export function Chips<T extends string>({ label, options, value, onChange }: { label?: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={{ gap: 6 }}>
      {label ? <Label>{label}</Label> : null}
      <View style={f.chips}>
        {options.map((o) => (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: o.value === value }}
            style={[f.chip, o.value === value && f.chipOn]}>
            <Text style={[f.chipText, o.value === value && { color: '#fff' }]}>{o.label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const toDate = (day: string, time = '12:00') => {
  const [y, m, d] = day.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm);
};
const pad = (n: number) => String(n).padStart(2, '0');

function Picker({ label, display, mode, value, onPick }: { label: string; display: string; mode: 'date' | 'time'; value: Date; onPick: (d: Date) => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);
  const press = () => {
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ value, mode, is24Hour: true, onValueChange: (_e, d) => onPick(d) });
    } else {
      setDraft(value);
      setOpen(true);
    }
  };
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Label>{label}</Label>
      <Pressable onPress={press} accessibilityRole="button" accessibilityLabel={`${label}: ${display}`} style={f.input}>
        <Text style={{ fontSize: 17, color: colors.text, fontWeight: '600' }}>{display}</Text>
      </Pressable>
      {Platform.OS === 'ios' ? (
        <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
          <View style={f.sheetBack}>
            <View style={f.sheet}>
              <DateTimePicker value={draft} mode={mode} display={mode === 'date' ? 'inline' : 'spinner'} locale="cs-CZ" onValueChange={(_e, d) => setDraft(d)} />
              <Button
                title="Hotovo"
                onPress={() => {
                  onPick(draft);
                  setOpen(false);
                }}
              />
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

// V prohlížeči se použije jeho vlastní výběr data a času (kalendář i psaní z klávesnice).
function WebPicker({ label, mode, value, onChange }: { label: string; mode: 'date' | 'time'; value: string; onChange: (v: string) => void }) {
  return (
    <View style={{ gap: 6, flex: 1 }}>
      <Label>{label}</Label>
      {createElement('input', {
        type: mode,
        value,
        'aria-label': label,
        required: true,
        onChange: (e: ChangeEvent<HTMLInputElement>) => e.target.value && onChange(e.target.value),
        style: { boxSizing: 'border-box', width: '100%', minHeight: 50, border: '2px solid #D5DDE8', borderRadius: 10, padding: 12, font: '600 17px system-ui, sans-serif', color: colors.text, background: '#fff' },
      })}
    </View>
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string; onChange: (day: string) => void }) {
  if (isWeb) return <WebPicker label={label} mode="date" value={value} onChange={onChange} />;
  return <Picker label={label} mode="date" display={czDate(value)} value={toDate(value)} onPick={(d) => onChange(isoDay(d))} />;
}

export function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (time: string) => void }) {
  if (isWeb) return <WebPicker label={label} mode="time" value={value} onChange={onChange} />;
  return <Picker label={label} mode="time" display={value} value={toDate('2027-01-01', value)} onPick={(d) => onChange(`${pad(d.getHours())}:${pad(d.getMinutes())}`)} />;
}

/** Výběr letiště: napíšete město (i bez háčků) nebo kód a ťuknete na výsledek. */
export function AirportField({ label, value, onChange }: { label: string; value?: string; onChange: (code: string | undefined) => void }) {
  const [q, setQ] = useState('');
  const selected = getAirport(value);
  if (selected) {
    return (
      <View style={{ gap: 6 }}>
        <Label>{label}</Label>
        <Pressable onPress={() => onChange(undefined)} accessibilityRole="button" accessibilityHint="Ťukněte pro změnu" style={[f.input, f.selected]}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, flex: 1 }}>{airportLabel(selected)}</Text>
          <Text style={{ color: colors.navy2, fontWeight: '700' }}>Změnit</Text>
        </Pressable>
      </View>
    );
  }
  const results = searchAirports(q, 6);
  return (
    <View style={{ gap: 6 }}>
      <Field label={label} value={q} onChangeText={setQ} placeholder="Město nebo kód letiště, např. Dubaj" autoCorrect={false} />
      {results.map((a) => (
        <Pressable
          key={a.code}
          onPress={() => {
            onChange(a.code);
            setQ('');
          }}
          accessibilityRole="button"
          style={f.result}>
          <Text style={{ fontSize: 16, color: colors.text }}>
            <Text style={{ fontWeight: '800' }}>{a.code}</Text> · {airportLabel(a).replace(` (${a.code})`, '')}
          </Text>
        </Pressable>
      ))}
      {q.length >= 2 && results.length === 0 ? <Text style={{ color: colors.muted }}>Nic nenalezeno, zkuste jiný název.</Text> : null}
    </View>
  );
}

export function confirmDelete(what: string, onOk: () => void) {
  showDialog('Smazat?', `Opravdu smazat: ${what}?`, [
    { text: 'Ne', style: 'cancel' },
    { text: 'Smazat', style: 'destructive', onPress: onOk },
  ]);
}

const f = StyleSheet.create({
  input: { borderWidth: 2, borderColor: '#D5DDE8', borderRadius: 10, padding: 12, fontSize: 16, color: colors.text, backgroundColor: '#fff', minHeight: 50, justifyContent: 'center' },
  selected: { flexDirection: 'row', alignItems: 'center', borderColor: colors.gold },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 12, backgroundColor: '#fff', justifyContent: 'center', borderWidth: 2, borderColor: '#D5DDE8' },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipText: { fontWeight: '700', color: colors.navy, fontSize: 15 },
  result: { padding: 12, backgroundColor: '#fff', borderRadius: 10, borderWidth: 1, borderColor: colors.line },
  sheetBack: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' },
  sheet: { backgroundColor: '#fff', padding: 16, paddingBottom: 40, borderTopLeftRadius: 20, borderTopRightRadius: 20, gap: 12 },
});

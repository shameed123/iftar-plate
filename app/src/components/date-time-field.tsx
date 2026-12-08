import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Keyboard, Modal, Platform, StyleSheet, View } from 'react-native';
import { localDay } from '../api';
import { glass } from '../theme';
import { FrostedView } from './frosted-view';
import { Button, Field, IconButton, Type } from './ui';

export type DateTimeFieldProps = {
  label: string;
  mode: 'date' | 'time';
  value: string;
  onChange: (value: string) => void;
};

export function DateTimeField({ label, mode, value, onChange }: DateTimeFieldProps) {
  const [selection, setSelection] = useState<Date>();
  const isDate = mode === 'date';

  function confirm(date: Date) {
    const iso = date.toISOString();
    onChange(isDate ? iso.slice(0, 10) : iso.slice(11, 16));
    setSelection(undefined);
  }

  function openPicker() {
    Keyboard.dismiss();
    // The form stores local pickup values. Use UTC in the widget to preserve the selected digits.
    const parsed = new Date(isDate ? `${value}T00:00:00Z` : `2000-01-01T${value}:00Z`);
    const date = Number.isNaN(parsed.getTime())
      ? new Date(isDate ? `${localDay()}T00:00:00Z` : '2000-01-01T12:00:00Z')
      : parsed;

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({ mode, value: date, timeZoneName: 'UTC', is24Hour: true, onValueChange: (_, next) => confirm(next) });
      return;
    }
    setSelection(date);
  }

  return <>
    <View style={s.field}>
      <View style={s.input}>
        <Field label={label} placeholder={isDate ? 'YYYY-MM-DD' : 'HH:MM'} value={value}
          maxLength={isDate ? 10 : 5} onChangeText={onChange} />
      </View>
      <IconButton label={`Pick ${label.toLowerCase()}`} name={isDate ? 'calendar-outline' : 'time-outline'} onPress={openPicker} />
    </View>
    {selection ? (
      <Modal transparent animationType="fade" onRequestClose={() => setSelection(undefined)}>
        <View style={s.backdrop}>
          <FrostedView accessibilityViewIsModal style={s.dialog}>
            <Type variant="sub">{label}</Type>
            <DateTimePicker mode={mode} value={selection} timeZoneName="UTC" locale="en-GB" display="spinner"
              onValueChange={(_, next) => setSelection(next)} />
            <View style={s.actions}>
              <Button tone="outline" label="Cancel" onPress={() => setSelection(undefined)} />
              <Button label="Done" onPress={() => confirm(selection)} />
            </View>
          </FrostedView>
        </View>
      </Modal>
    ) : null}
  </>;
}

const s = StyleSheet.create({
  field: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  input: { flex: 1 },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 12, backgroundColor: glass.scrim },
  dialog: { ...glass.dialog, width: '100%', maxWidth: 440, borderRadius: 19, padding: 12, gap: 8 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});

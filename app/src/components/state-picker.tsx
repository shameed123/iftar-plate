import { useState } from 'react';
import { FlatList, Keyboard, Modal, Pressable, StyleSheet, View } from 'react-native';
import { stateOptions, usStates } from '../data/us-states';
import { c, common, glass } from '../theme';
import { FrostedView } from './frosted-view';
import { Icon, IconButton, Type } from './ui';

export function StatePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const [open, setOpen] = useState(false);
  const selected = usStates[value as keyof typeof usStates];

  return <View style={s.field}>
    <Type variant="label">State</Type>
    <Pressable accessibilityRole="button" accessibilityLabel="State" accessibilityValue={{ text: selected ?? 'Select a state' }}
      accessibilityState={{ expanded: open }} style={[common.spread, s.input]} onPress={() => { Keyboard.dismiss(); setOpen(true); }}>
      <Type style={{ fontSize: 16, color: selected ? c.ink : c.muted }}>{selected ?? 'Select a state'}</Type>
      <Icon name="chevron-down" size={18} color={c.muted} />
    </Pressable>
    <Modal transparent visible={open} animationType="fade" onRequestClose={() => setOpen(false)}>
      <View style={s.backdrop}>
        <FrostedView accessibilityViewIsModal style={s.modal}>
          <View style={common.spread}>
            <Type variant="sub">Select a state</Type>
            <IconButton label="Close state picker" name="close" onPress={() => setOpen(false)} />
          </View>
          <FlatList data={stateOptions} extraData={value} keyExtractor={([code]) => code} renderItem={({ item: [code, name] }) => (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: value === code }} style={s.option}
              onPress={() => { onChange(code); setOpen(false); }}>
              <Type>{name}</Type>
              {value === code ? <Icon name="checkmark" size={18} color={c.rust} /> : null}
            </Pressable>
          )} />
        </FrostedView>
      </View>
    </Modal>
  </View>;
}

const s = StyleSheet.create({
  field: { gap: 5 },
  input: { ...glass.control, minHeight: 46, paddingHorizontal: 13, borderRadius: 12 },
  backdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: glass.scrim },
  modal: { ...glass.dialog, height: '70%', width: '100%', maxWidth: 440, borderRadius: 19, padding: 17, gap: 8 },
  option: { ...common.spread, minHeight: 44, paddingHorizontal: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line },
});

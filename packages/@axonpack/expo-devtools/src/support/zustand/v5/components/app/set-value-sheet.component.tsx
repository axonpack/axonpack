import { useState } from 'react';
import { Keyboard, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { BottomSheet } from '../../../../../core/components/ui/bottom-sheet.ui';
import { Chip } from '../../../../../core/components/ui/chip.ui';
import { InsetPadding } from '../../../../../core/components/ui/inset-padding.ui';
import { TextArea } from '../../../../../core/components/ui/text-area.ui';
import { TextField } from '../../../../../core/components/ui/text-field.ui';
import { TOUCH_TARGET } from '../../../../../core/constants/metrics.const';
import { makeThemedStyles } from '../../../../../core/utils/themed-styles.util';
import { useZustandStore, zustandStore } from '../../stores/zustand.store';
import { parseStatePath, parseTypedValue } from '../../utils/set-state-path.util';

/** Set one value in a store, typed as JSON. It goes through the store's own `setState`. */
export function SetValueSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const styles = useStyles();
  const names = useZustandStore(zustandStore.getStoreNames);
  const [picked, setPicked] = useState<string | null>(null);
  const [pathText, setPathText] = useState('');
  const [valueText, setValueText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const store = picked ?? zustandStore.getPickedStore() ?? names[0];
  const path = parseStatePath(pathText);
  const parsed = parseTypedValue(valueText);
  const ready = store !== undefined && path.length > 0 && parsed.ok;

  function submit() {
    if (!ready) return;
    const message = zustandStore.setValue(store, path, parsed.value);
    if (message === null) {
      // The sheet closing does not blur the field, so the keyboard would stay up over the list.
      Keyboard.dismiss();
      onClose();
    } else setError(message);
  }

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      headerContent={<Text style={styles.title}>Set a value</Text>}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {names.length > 1 && (
          <View style={styles.chips}>
            {names.map((name) => (
              <Chip
                key={name}
                label={name}
                active={name === store}
                onPress={() => setPicked(name)}
              />
            ))}
          </View>
        )}
        <TextField
          label="Key"
          value={pathText}
          onChangeText={(next) => {
            setPathText(next);
            setError(null);
          }}
          placeholder="count, or todos[0].done"
        />
        <View style={styles.field}>
          <Text style={styles.label}>Value (JSON)</Text>
          <TextArea
            value={valueText}
            onChangeText={(next) => {
              setValueText(next);
              setError(null);
            }}
            placeholder='42, "text", true or { "a": 1 }'
            minHeight={72}
            bordered
          />
        </View>
        <TouchableOpacity
          style={[styles.button, !ready && styles.buttonOff]}
          disabled={!ready}
          onPress={submit}>
          <Text style={styles.buttonLabel}>Set</Text>
        </TouchableOpacity>
        {(error ?? parsed.error) && <Text style={styles.error}>{error ?? parsed.error}</Text>}
        <InsetPadding edge="bottom" avoidKeyboard />
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeThemedStyles((COLORS) => ({
  title: {
    flex: 1,
    paddingLeft: 12,
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  content: {
    padding: 12,
    gap: 10,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  field: {
    gap: 4,
  },
  label: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  button: {
    minHeight: TOUCH_TARGET.min,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: COLORS.accent,
  },
  buttonOff: {
    opacity: 0.4,
  },
  buttonLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#ffffff',
  },
  error: {
    fontSize: 12,
    color: COLORS.error,
  },
}));

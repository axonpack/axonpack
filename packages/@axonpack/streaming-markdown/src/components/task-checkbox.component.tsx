import { Pressable, Text, View } from 'react-native';

import type { RenderEnv } from '../types/render-env.type';

/** The box in front of a `- [ ]` item. It can be pressed only when the app passes `onTaskToggle`. */
export function TaskCheckbox({
  checked,
  line,
  env,
}: {
  checked: boolean;
  line: number;
  env: RenderEnv;
}) {
  const { s, onTaskToggle } = env;
  return (
    <Pressable
      accessibilityRole="checkbox"
      aria-checked={checked}
      aria-disabled={!onTaskToggle}
      disabled={!onTaskToggle}
      hitSlop={8}
      onPress={() => onTaskToggle?.(line, !checked)}
      style={s.listMarker}>
      <View style={[s.checkbox, checked && s.checkboxChecked]}>
        {checked ? <Text style={s.checkboxMark}>✓</Text> : null}
      </View>
    </Pressable>
  );
}

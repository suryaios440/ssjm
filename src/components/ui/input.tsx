import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { useState, type ReactNode } from 'react';

import { Colors, Radius, Spacing, Typography } from '@/theme';
import { componentTokens } from '@/theme/components';

type InputProps = TextInputProps & { label?: string; error?: string; leftAccessory?: ReactNode; rightAccessory?: ReactNode };

export function Input({ label, error, style, leftAccessory, rightAccessory, onFocus, onBlur, ...props }: InputProps) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={styles.container}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.field, focused && styles.focused, error && styles.fieldError]}>
        {leftAccessory}
        <TextInput
          placeholderTextColor={Colors.textSecondary}
          selectionColor={Colors.accent}
          style={[styles.input, style]}
          accessibilityLabel={props.accessibilityLabel ?? label}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          {...props}
        />
        {rightAccessory}
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: Spacing.xs, width: '100%' },
  label: { color: Colors.text, fontSize: Typography.sizeSm, fontWeight: '600' },
  field: { minHeight: componentTokens.inputHeight, width: '100%', flexDirection: 'row', alignItems: 'center', paddingRight: Spacing.md, borderWidth: componentTokens.controlBorderWidth, borderColor: Colors.border, borderRadius: Radius.md, backgroundColor: Colors.surface },
  focused: { borderColor: Colors.inputFocus, boxShadow: '0px 0px 5px rgba(176, 141, 60, 0.14)' },
  fieldError: { borderColor: Colors.negative },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingHorizontal: Spacing.md,
    outlineWidth: 0,
    backgroundColor: 'transparent',
    color: Colors.text,
    fontSize: Typography.sizeMd,
  },
  accessory: { flexDirection: 'row', alignItems: 'center', paddingLeft: Spacing.md },
  error: { color: Colors.negative, fontSize: Typography.sizeXs },
});

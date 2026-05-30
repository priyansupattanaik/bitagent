import React from 'react';
import { TextInput, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderWidth, shadows, borderRadius, typography } from '../../theme/neoBrutalism';

interface BrutalInputProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  numberOfLines?: number;
  style?: ViewStyle;
  textStyle?: TextStyle;
  editable?: boolean;
}

export const BrutalInput: React.FC<BrutalInputProps> = ({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  numberOfLines = 1,
  style,
  textStyle,
  editable = true,
}) => {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.textMuted}
      multiline={multiline}
      numberOfLines={multiline ? numberOfLines : 1}
      editable={editable}
      style={[
        styles.input,
        {
          backgroundColor: editable ? colors.background : colors.surface,
          borderColor: colors.border,
          minHeight: multiline ? 100 : 48,
        },
        shadows.sm,
        style,
        textStyle,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  input: {
    borderWidth: borderWidth.regular,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    fontFamily: typography.fontFamily.regular,
    fontSize: typography.sizes.md,
    color: colors.textPrimary,
  },
});
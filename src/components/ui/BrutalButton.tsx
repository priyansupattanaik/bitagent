import React from 'react';
import { TouchableOpacity, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors, spacing, borderWidth, shadows, borderRadius, typography } from '../../theme/neoBrutalism';

interface BrutalButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'accent' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const BrutalButton: React.FC<BrutalButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  style,
  textStyle,
}) => {
  const getBackgroundColor = () => {
    switch (variant) {
      case 'primary': return colors.background;
      case 'secondary': return colors.surface;
      case 'accent': return colors.accent;
      case 'danger': return colors.error;
      default: return colors.background;
    }
  };

  const getSizeStyles = (): ViewStyle => {
    switch (size) {
      case 'sm': return { paddingVertical: spacing.sm, paddingHorizontal: spacing.md };
      case 'lg': return { paddingVertical: spacing.lg, paddingHorizontal: spacing.xl };
      default: return { paddingVertical: spacing.md, paddingHorizontal: spacing.lg };
    }
  };

  const getTextSize = (): number => {
    switch (size) {
      case 'sm': return typography.sizes.sm;
      case 'lg': return typography.sizes.lg;
      default: return typography.sizes.md;
    }
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.8}
      style={[
        styles.button,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: colors.border,
          ...getSizeStyles(),
          opacity: disabled ? 0.5 : 1,
        },
        shadows.md,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          {
            fontSize: getTextSize(),
            color: variant === 'accent' ? colors.textInverse : colors.textPrimary,
          },
          textStyle,
        ]}
      >
        {title}
      </Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  button: {
    borderWidth: borderWidth.regular,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: typography.fontFamily.bold,
    fontWeight: 'bold',
  },
});
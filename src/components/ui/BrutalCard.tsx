import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, spacing, borderWidth, shadows, borderRadius } from '../../theme/neoBrutalism';

interface BrutalCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'accent' | 'warning';
  style?: ViewStyle;
  noShadow?: boolean;
}

export const BrutalCard: React.FC<BrutalCardProps> = ({
  children,
  variant = 'default',
  style,
  noShadow = false,
}) => {
  const getBackgroundColor = () => {
    switch (variant) {
      case 'accent': return colors.accent;
      case 'warning': return colors.warning;
      default: return colors.background;
    }
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: getBackgroundColor(),
          borderColor: colors.border,
        },
        !noShadow && shadows.lg,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: borderWidth.regular,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    margin: spacing.md,
  },
});
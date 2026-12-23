import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius, space } from '@/theme';

type Variant = 'primary' | 'secondary' | 'danger';

export function Button({
  label,
  variant = 'secondary',
  icon,
  style,
  ...rest
}: { label: string; variant?: Variant; icon?: ReactNode; style?: StyleProp<ViewStyle> } & Omit<PressableProps, 'style'>) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.primary,
        variant === 'danger' && styles.danger,
        pressed && { opacity: 0.75 },
        rest.disabled && { opacity: 0.4 },
        style,
      ]}
      {...rest}>
      {icon}
      <Text
        style={[
          styles.label,
          variant === 'primary' && { color: colors.bg },
          variant === 'danger' && { color: colors.danger },
        ]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function SectionLabel({ children }: { children: ReactNode }) {
  return <Text style={styles.section}>{children}</Text>;
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    minHeight: 48,
    paddingHorizontal: space.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primary: { backgroundColor: colors.amber, borderColor: colors.amber },
  danger: { borderColor: colors.danger },
  label: { fontFamily: fonts.medium, fontSize: 16, color: colors.text },
  section: {
    fontFamily: fonts.mono,
    fontSize: 12,
    letterSpacing: 2,
    color: colors.amber,
    textTransform: 'uppercase',
    marginTop: space.xl,
    marginBottom: space.sm,
  },
});

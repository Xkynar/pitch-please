import Svg, { Circle, Line, Path } from 'react-native-svg';
import { Text, View } from 'react-native';

import { colors, fonts } from '@/theme';

/** Guitar pick holding a tuner needle. Drawn from design/Main.dc.html. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size * 1.04} viewBox="0 0 100 104" accessibilityLabel="PitchPlease logo">
      <Path
        d="M50 6 C78 6 94 20 94 38 C94 62 68 86 50 98 C32 86 6 62 6 38 C6 20 22 6 50 6Z"
        fill="none"
        stroke={colors.text}
        strokeWidth={6}
        strokeLinejoin="round"
      />
      <Path d="M26 62 A26 26 0 0 1 74 62" fill="none" stroke={colors.muted} strokeWidth={6} strokeLinecap="round" />
      <Path d="M38 41 A26 26 0 0 1 62 41" fill="none" stroke={colors.teal} strokeWidth={6} strokeLinecap="round" />
      <Line x1={50} y1={64} x2={57} y2={32} stroke={colors.amber} strokeWidth={6} strokeLinecap="round" />
      <Circle cx={50} cy={64} r={6} fill={colors.amber} />
    </Svg>
  );
}

export function Wordmark({ size = 22 }: { size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.4 }}>
      <LogoMark size={size * 1.3} />
      <Text style={{ fontFamily: fonts.bold, fontSize: size, color: colors.text, letterSpacing: -0.5 }}>
        Pitch<Text style={{ color: colors.amber }}>Please</Text>
      </Text>
    </View>
  );
}

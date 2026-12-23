import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { IN_TUNE_CENTS } from '@/domain/pitch';
import { colors } from '@/theme';

const W = 280;
const H = 150;
const R = 120;
const CX = W / 2;
const CY = 140;
const RANGE = 50; // cents at each end of the arc

function point(cents: number, r = R) {
  const a = ((cents / RANGE) * 90 - 90) * (Math.PI / 180);
  return { x: CX + r * Math.cos(a), y: CY + r * Math.sin(a) };
}

function arc(from: number, to: number, r = R) {
  const a = point(from, r);
  const b = point(to, r);
  return `M${a.x} ${a.y} A${r} ${r} 0 0 1 ${b.x} ${b.y}`;
}

/** Semicircle from -50 to +50 cents with a teal in-tune zone and the amber needle. */
export function TunerGauge({ cents, active }: { cents: number | null; active: boolean }) {
  const [angle] = useState(() => new Animated.Value(0));
  const target = cents === null ? 0 : Math.max(-RANGE, Math.min(RANGE, cents));
  const inTune = cents !== null && Math.abs(cents) <= IN_TUNE_CENTS;

  useEffect(() => {
    Animated.timing(angle, {
      toValue: (target / RANGE) * 90,
      duration: 120,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [angle, target]);

  const rotate = angle.interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] });
  const needleColor = !active ? colors.muted : inTune ? colors.teal : colors.amber;

  return (
    <View style={{ width: W, height: H }} accessibilityLabel={cents === null ? 'No note' : `${Math.round(cents)} cents`}>
      <Svg width={W} height={H}>
        <Path d={arc(-RANGE, RANGE)} fill="none" stroke={colors.border} strokeWidth={10} strokeLinecap="round" />
        <Path d={arc(-IN_TUNE_CENTS * 2, IN_TUNE_CENTS * 2)} fill="none" stroke={colors.teal} strokeWidth={10} strokeLinecap="round" />
        {[-40, -30, -20, -10, 10, 20, 30, 40].map((c) => {
          const a = point(c, R - 14);
          const b = point(c, R - (c % 20 === 0 ? 24 : 19));
          return <Path key={c} d={`M${a.x} ${a.y} L${b.x} ${b.y}`} stroke={colors.muted} strokeWidth={2} strokeLinecap="round" />;
        })}
      </Svg>
      <Animated.View style={[styles.needleWrap, { transform: [{ rotate }] }]} pointerEvents="none">
        <View style={[styles.needle, { backgroundColor: needleColor }]} />
      </Animated.View>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill} pointerEvents="none">
        <Circle cx={CX} cy={CY} r={9} fill={needleColor} />
      </Svg>
    </View>
  );
}

const NEEDLE = R - 18;
const styles = StyleSheet.create({
  // A box twice the needle's length centred on the pivot, so rotating it pivots there.
  needleWrap: {
    position: 'absolute',
    left: CX - NEEDLE,
    top: CY - NEEDLE,
    width: NEEDLE * 2,
    height: NEEDLE * 2,
    alignItems: 'center',
  },
  needle: { width: 5, height: NEEDLE, borderRadius: 3 },
});

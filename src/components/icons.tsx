import type { ColorValue } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colors } from '@/theme';

export function StarIcon({ filled, size = 22 }: { filled: boolean; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.2l2.6 5.5 6 .7-4.4 4.1 1.2 5.9L12 16.5l-5.4 2.9 1.2-5.9L3.4 9.4l6-.7z"
        fill={filled ? colors.amber : 'none'}
        stroke={filled ? colors.amber : colors.muted}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronIcon({ direction, size = 20, color = colors.text }: { direction: 'up' | 'down' | 'right'; size?: number; color?: string }) {
  const d = { up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', right: 'M9 6l6 6-6 6' }[direction];
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={d} fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

export function PlusIcon({ size = 20, color = colors.bg }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
    </Svg>
  );
}

export function TunerTabIcon({ color, size = 24 }: { color: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M3.5 16a8.5 8.5 0 0 1 17 0" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M12 16l3-7" stroke={color} strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

export function TuningsTabIcon({ color, size = 24 }: { color: ColorValue; size?: number }) {
  // Six strings over a nut.
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 5h16" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      <Path d="M6 8v12M9.2 8v12M12.4 8v12M15.6 8v12M18.8 8v12" stroke={color} strokeWidth={1.4} strokeLinecap="round" />
    </Svg>
  );
}

export function SongsTabIcon({ color, size = 24 }: { color: ColorValue; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M9 18V5l11-2v13" fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" />
      <Path d="M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z" fill={color} />
    </Svg>
  );
}

export function SpeakerIcon({ size = 20, color = colors.text }: { size?: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 9h4l5-4v14l-5-4H4z" fill={color} />
      <Path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

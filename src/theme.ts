/** Night Stage visual identity. See docs/DESIGN.md §5. */
export const colors = {
  bg: '#0E1116', // stage black
  surface: '#161B23', // panel
  surfaceRaised: '#1C2330',
  border: '#262E3B',
  muted: '#3B4556',
  text: '#E8ECF2', // chalk
  textDim: '#A9B2C1',
  amber: '#F5A524', // needle amber, the accent
  amberHover: '#FFC861',
  teal: '#2DD4BF', // in tune
  danger: '#F87171',
} as const;

export const fonts = {
  regular: 'SpaceGrotesk_400Regular',
  medium: 'SpaceGrotesk_500Medium',
  bold: 'SpaceGrotesk_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoBold: 'JetBrainsMono_600SemiBold',
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 10, md: 14, lg: 20, pill: 999 } as const;

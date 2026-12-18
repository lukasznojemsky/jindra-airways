import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/theme';

// Logo Jindra Airways, varianta A: zlatý kruh s námořnicky modrým letadlem.
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 32 32" accessibilityLabel="Logo Jindra Airways">
      <Circle cx={16} cy={16} r={15} fill={colors.gold} />
      <Path d="M5 16l3-0.8 7-0.2 4-8h2l-2 8 7-1 2-3h2l-1 5 1 5h-2l-2-3-7-1 2 8h-2l-4-8-7-0.2z" fill={colors.navy} />
    </Svg>
  );
}

type IconProps = { color: string; size?: number };

export function IconDeck({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 18a8 8 0 1 1 16 0" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M12 18l4-6" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function IconTrips({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={3} y={5} width={18} height={16} rx={3} fill="none" stroke={color} strokeWidth={2} />
      <Path d="M3 10h18M8 3v4M16 3v4" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function IconCheck({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Rect x={4} y={4} width={16} height={16} rx={4} fill="none" stroke={color} strokeWidth={2} />
      <Path d="M8 12l3 3 5-6" fill="none" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function IconGlobe({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={12} cy={12} r={9} fill="none" stroke={color} strokeWidth={2} />
      <Path d="M3 12h18M12 3c4 4 4 14 0 18M12 3c-4 4-4 14 0 18" fill="none" stroke={color} strokeWidth={1.6} />
    </Svg>
  );
}

export function IconMore({ color, size = 24 }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Circle cx={5} cy={12} r={2} fill={color} />
      <Circle cx={12} cy={12} r={2} fill={color} />
      <Circle cx={19} cy={12} r={2} fill={color} />
    </Svg>
  );
}

export function IconTick({ size = 16 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 16 16">
      <Path d="M3 8l3 3 7-7" fill="none" stroke="#fff" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

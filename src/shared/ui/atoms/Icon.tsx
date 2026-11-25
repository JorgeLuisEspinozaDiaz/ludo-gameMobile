import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '@/shared/theme/theme';

export type { LucideIcon } from 'lucide-react-native';

/** Átomo de ícono: mismos íconos (Lucide) que la web. */
export function Icon({
  icon: Glyph,
  size = 18,
  color,
  strokeWidth = 2.2,
}: {
  icon: LucideIcon;
  size?: number;
  color?: string;
  strokeWidth?: number;
}) {
  const theme = useTheme();
  return (
    <Glyph size={size} color={color ?? theme.text} strokeWidth={strokeWidth} />
  );
}

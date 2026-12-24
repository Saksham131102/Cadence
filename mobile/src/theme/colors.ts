import { useColorScheme } from 'react-native';

export interface CadencePalette {
  canvas: string;
  surface: string;
  subtle: string;
  border: string;
  text: string;
  secondaryText: string;
  mutedText: string;
  brand: string;
  brandDark: string;
  water: string;
  waterBg: string;
  waterBorder: string;
  fitness: string;
  fitnessBg: string;
  fitnessBorder: string;
  dsa: string;
  dsaBg: string;
  dsaBorder: string;
  lld: string;
  lldBg: string;
  lldBorder: string;
  hld: string;
  hldBg: string;
  hldBorder: string;
  success: string;
  successBg: string;
  danger: string;
  dangerBg: string;
}

export const LIGHT_PALETTE: CadencePalette = {
  canvas: '#F7F6F2',
  surface: '#FFFFFF',
  subtle: '#F0EEE8',
  border: '#E6E3DB',
  text: '#141619',
  secondaryText: '#5A626E',
  mutedText: '#848C98',
  brand: '#2E5A6B',
  brandDark: '#1E2D3D',
  water: '#0284C7',
  waterBg: '#E0F2FE',
  waterBorder: '#BAE6FD',
  fitness: '#0F766E',
  fitnessBg: '#CCFBF1',
  fitnessBorder: '#99F6E4',
  dsa: '#D97706',
  dsaBg: '#FEF3C7',
  dsaBorder: '#FDE68A',
  lld: '#4F46E5',
  lldBg: '#E0E7FF',
  lldBorder: '#C7D2FE',
  hld: '#E11D48',
  hldBg: '#FFE4E6',
  hldBorder: '#FECDD3',
  success: '#059669',
  successBg: '#D1FAE5',
  danger: '#DC2626',
  dangerBg: '#FEE2E2',
};

export const DARK_PALETTE: CadencePalette = {
  canvas: '#0D1015',
  surface: '#151A22',
  subtle: '#1C222D',
  border: '#262E3C',
  text: '#F2F4F8',
  secondaryText: '#98A3B5',
  mutedText: '#7A869A',
  brand: '#2DD4BF',
  brandDark: '#1E2D3D',
  water: '#38BDF8',
  waterBg: '#0C2A3E',
  waterBorder: '#075985',
  fitness: '#2DD4BF',
  fitnessBg: '#0B2F2C',
  fitnessBorder: '#115E59',
  dsa: '#FBBF24',
  dsaBg: '#32220B',
  dsaBorder: '#92400E',
  lld: '#818CF8',
  lldBg: '#1E1B4B',
  lldBorder: '#3730A3',
  hld: '#FB7185',
  hldBg: '#381320',
  hldBorder: '#9F1239',
  success: '#34D399',
  successBg: '#063226',
  danger: '#F87171',
  dangerBg: '#3B1219',
};

export function usePalette(): CadencePalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}

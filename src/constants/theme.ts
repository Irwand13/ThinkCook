export type ThemeMode = 'light' | 'dark';

// Palet terang mengikuti desain awal ThinkCook.
const light = {
  background: '#FAF3E7',
  card: '#FFFFFF',
  text: '#2B2118',
  secondary: '#6B5B4A',
  border: '#EFE3D3',
  primary: '#E4572E',
  primaryStrong: '#C7431F',
  primaryLight: '#FBE7DD',
  sage: '#647C4E',
  sageText: '#4A5E37',
  sageLight: '#E9EEDF',
  peach: '#F6C89F',
  onAccent: '#FFFFFF',
  white: '#FFFFFF',
  photoBackdrop: '#2B2118',
  offlineBanner: '#C7431F',
  scrim: 'rgba(43, 33, 24, 0.55)',
  sheetScrim: 'rgba(43, 33, 24, 0.48)',
};

const dark: typeof light = {
  background: '#1D1815',
  card: '#2B231E',
  text: '#FFF3E6',
  secondary: '#D1BEAD',
  border: '#645347',
  primary: '#FF9368',
  primaryStrong: '#FFA37D',
  primaryLight: '#482D22',
  sage: '#ACC68F',
  sageText: '#CDDFB5',
  sageLight: '#303B2A',
  peach: '#55392B',
  onAccent: '#291B12',
  white: '#FFFFFF',
  photoBackdrop: '#15110F',
  offlineBanner: '#683420',
  scrim: 'rgba(10, 7, 5, 0.72)',
  sheetScrim: 'rgba(10, 7, 5, 0.68)',
};

export const palettes = { light, dark };

// Setiap komponen membuat style sekali per tema, termasuk kartu di dalam daftar.
export function createThemedStyles<T>(create: (colors: typeof light) => T) {
  return { light: create(light), dark: create(dark) };
}

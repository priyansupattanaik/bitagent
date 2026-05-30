// Neo-Brutalism Design System for BitAgent
// High contrast, hard shadows, bold borders

export const colors = {
  // Primary palette
  background: '#FFFFFF',
  surface: '#F0F0F0',
  primary: '#000000',
  accent: '#FF00FF',     // Electric magenta
  accent2: '#00FFFF',    // Cyan
  accent3: '#FFFF00',    // Yellow
  
  // Functional
  success: '#00FF00',
  error: '#FF0000',
  warning: '#FFA500',
  info: '#0000FF',
  
  // Text
  textPrimary: '#000000',
  textInverse: '#FFFFFF',
  textMuted: '#666666',
  
  // Borders
  border: '#000000',
  borderLight: '#333333',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const borderWidth = {
  thin: 2,
  regular: 3,
  thick: 4,
  brutal: 6,
};

export const shadows = {
  // Hard shadows - no blur
  sm: {
    shadowColor: '#000000',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
  },
  md: {
    shadowColor: '#000000',
    shadowOffset: { width: 4, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000000',
    shadowOffset: { width: 6, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 6,
  },
  brutal: {
    shadowColor: '#000000',
    shadowOffset: { width: 8, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 8,
  },
};

export const typography = {
  fontFamily: {
    regular: 'System',
    medium: 'System',
    bold: 'System',
    mono: 'System',
  },
  sizes: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 24,
    xxl: 32,
    brutal: 48,
  },
};

export const borderRadius = {
  none: 0,
  sm: 2,
  md: 4,
  lg: 8,
  pill: 9999,
};
// Global theme constants for LuxegenieWatch

export const COLORS = {
  // Primary Brand Colors - Black & Gold
  primary: '#D4AF37',        // Gold
  primaryDark: '#B8941F',    // Darker Gold
  primaryLight: '#E8C968',   // Lighter Gold
  
  // Luxury Colors
  gold: '#D4AF37',           // Primary Gold
  goldLight: '#E8C968',      // Light Gold
  goldDark: '#B8941F',       // Dark Gold
  black: '#000000',          // Pure Black
  blackLight: '#1a1a1a',     // Light Black
  
  // Neutrals
  dark: '#000000',
  gray: {
    50: '#fafafa',
    100: '#f5f5f5',
    200: '#e5e5e5',
    300: '#d4d4d4',
    400: '#a3a3a3',
    500: '#737373',
    600: '#525252',
    700: '#404040',
    800: '#262626',
    900: '#171717',
  },
  white: '#ffffff',
  
  // Status Colors (with gold accents)
  success: '#10b981',        // Green for completed
  warning: '#D4AF37',        // Gold for pending
  error: '#ef4444',          // Red for urgent
  info: '#D4AF37',           // Gold for info
  
  // Service Call Status
  urgent: '#ef4444',         // Red - urgent call
  pending: '#D4AF37',        // Gold - pending
  active: '#10b981',         // Green - being handled
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  // Mobile app standard spacing
  screenPadding: 16,    // Standard screen margins
  cardPadding: 16,      // Mobile card padding
  sectionSpacing: 24,   // Between major sections
  itemSpacing: 12,      // Between related items
  componentSpacing: 32, // Between major components
  safeArea: 'auto',     // Uses device safe area
};

export const FONT_SIZES = {
  xs: 12,   // Small labels
  sm: 14,   // Secondary text
  base: 16, // Body text
  lg: 18,   // Emphasis text
  xl: 20,   // Section headers
  '2xl': 24, // Page titles
  '3xl': 32, // Hero text
  '4xl': 40, // Large display text
  '5xl': 48, // Extra large display
};

// Universal Mobile Display Specs (Responsive)
export const DISPLAY = {
  // No fixed dimensions - adapts to device screen
  minWidth: 320,   // Minimum supported width
  minHeight: 568,  // Minimum supported height (iPhone SE)
  maxWidth: 1024,  // Maximum optimized width (tablet)
  maxHeight: 1366, // Maximum optimized height (tablet)
  aspectRatio: 'auto', // Adapts to device aspect ratio
  density: 'auto',     // Uses device density
  refreshRate: 60,     // Standard refresh rate
};

// Touch Target Sizes (optimized for mobile interaction)
export const TOUCH_TARGETS = {
  minimum: 44,  // iOS minimum touch target
  optimal: 48,  // Android minimum touch target
  comfortable: 56, // Comfortable touch target
  large: 64,    // Large buttons/important actions
  extraLarge: 72, // Extra large touch targets
};

// Icon Sizes (Mobile Standards)
export const ICON_SIZES = {
  extraSmall: 16, // 16dp
  small: 20,      // 20dp
  medium: 24,     // 24dp (standard)
  large: 32,      // 32dp
  extraLarge: 48, // 48dp
  hero: 64,       // 64dp (large displays)
};

// Component Heights (Mobile App Standards)
export const COMPONENT_HEIGHTS = {
  listItem: 72,        // Standard mobile list item
  listItemSmall: 56,   // Compact list item
  listItemLarge: 88,   // Large list item
  button: 48,          // Standard button height
  buttonLarge: 56,     // Large button height
  buttonSmall: 40,     // Small button height
  header: 56,          // Standard app bar height
  headerLarge: 64,     // Large app bar height
  footer: 72,          // Bottom navigation height
  tabBar: 56,          // Tab bar height
  searchBar: 48,       // Search input height
  card: 'auto',        // Card height adapts to content
};

export const BORDER_RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
};

export const SHADOWS = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 8,
  },
};

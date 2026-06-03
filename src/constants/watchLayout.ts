/**
 * Universal Mobile App Layout Configuration
 * 
 * Responsive design that adapts to any mobile device screen size
 * Supports phones, tablets, and various aspect ratios
 */

export const MOBILE_CONFIG = {
  // Dynamic dimensions - adapts to device
  usableWidth: 'auto',  // Uses full width minus margins
  usableHeight: 'auto', // Uses full height minus system bars
  
  // Content zones (responsive margins)
  contentZone: {
    top: 16,      // Top margin (adjusts for status bar)
    right: 16,    // Right margin
    bottom: 16,   // Bottom margin (adjusts for navigation)
    left: 16,     // Left margin
  },
  
  // Responsive padding for different screen sizes
  responsivePadding: {
    small: 16,    // Phones (< 600dp width)
    medium: 24,   // Large phones/small tablets (600-840dp)
    large: 32,    // Tablets (> 840dp width)
  },
  
  // Maximum content widths for readability on large screens
  maxContentWidth: 600, // Maximum content width on tablets
  
  // Minimum dimensions for components
  minContentWidth: 280, // Minimum supported width
};

// Layout patterns for mobile app screens
export const MOBILE_LAYOUTS = {
  // Full screen with header and content
  withHeader: {
    headerHeight: 56,
    contentHeight: 'auto', // Fills remaining space
  },
  
  // Full screen with header and footer
  withHeaderFooter: {
    headerHeight: 56,
    footerHeight: 72,     // Bottom navigation height
    contentHeight: 'auto', // Fills space between header and footer
  },
  
  // Centered content (for splash, success screens)
  centered: {
    contentHeight: '100%', // Full screen height
  },
  
  // List view (for scrollable lists)
  list: {
    itemHeight: 72,       // Standard mobile list item height
    itemHeightCompact: 56, // Compact list items
    itemsVisible: 'auto',  // Adapts to screen height
  },
  
  // Tab layout
  withTabs: {
    headerHeight: 56,
    tabHeight: 48,
    contentHeight: 'auto',
  },
};

// Typography scale optimized for mobile devices
export const MOBILE_TYPOGRAPHY = {
  hero: {
    fontSize: 32,
    lineHeight: 40,
    fontWeight: '700' as const,
  },
  title: {
    fontSize: 24,
    lineHeight: 32,
    fontWeight: '600' as const,
  },
  headline: {
    fontSize: 20,
    lineHeight: 28,
    fontWeight: '600' as const,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '500' as const,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400' as const,
  },
  bodySmall: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '400' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '400' as const,
  },
  label: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500' as const,
  },
};

// Animation durations for mobile interactions
export const MOBILE_ANIMATIONS = {
  fast: 200,     // Quick transitions
  normal: 300,   // Standard transitions
  slow: 500,     // Emphasis animations
  pageTransition: 250, // Screen transitions
  modalTransition: 300, // Modal animations
};

// Mobile interaction patterns
export const MOBILE_INTERACTIONS = {
  // Touch targets (accessibility compliant)
  minTouchTarget: 44,   // iOS minimum
  androidMinTarget: 48, // Android minimum
  comfortableTarget: 56, // Comfortable size
  
  // Gesture thresholds
  swipeThreshold: 60,   // minimum distance for swipe
  longPressDelay: 500,  // long press duration
  
  // Feedback durations
  tapFeedbackDuration: 150,
  rippleEffect: 300,
  
  // Multi-touch
  doubleTapTimeout: 300,
  pinchThreshold: 10,   // minimum pinch distance
};

// Mobile component dimensions
export const MOBILE_COMPONENTS = {
  // Avatar sizes
  avatarTiny: 24,
  avatarSmall: 32,
  avatarMedium: 48,
  avatarLarge: 64,
  avatarXLarge: 96,
  
  // Badge sizes
  badgeSmall: 16,
  badge: 20,
  badgeLarge: 24,
  
  // Progress indicators
  progressHeight: 4,
  progressHeightLarge: 8,
  progressHeightXLarge: 12,
  
  // Dividers
  dividerHeight: 1,
  dividerThick: 2,
  
  // Cards
  cardMinHeight: 64,
  cardMaxHeight: 'auto', // No maximum height constraint
  cardRadius: 12,
  
  // Bottom sheets
  bottomSheetRadius: 16,
  modalRadius: 12,
};

export default {
  MOBILE_CONFIG,
  MOBILE_LAYOUTS,
  MOBILE_TYPOGRAPHY,
  MOBILE_ANIMATIONS,
  MOBILE_INTERACTIONS,
  MOBILE_COMPONENTS,
};

// Legacy exports for backward compatibility
export const WATCH_CONFIG = MOBILE_CONFIG;
export const WATCH_LAYOUTS = MOBILE_LAYOUTS;
export const WATCH_TYPOGRAPHY = MOBILE_TYPOGRAPHY;
export const WATCH_ANIMATIONS = MOBILE_ANIMATIONS;
export const WATCH_INTERACTIONS = MOBILE_INTERACTIONS;
export const WATCH_COMPONENTS = MOBILE_COMPONENTS;

# LuxegenieWatch - Fire-Boltt Dream Smart Watch App

## 🎯 Target Device: Fire-Boltt Dream

### Display Specifications
- **Screen Size**: 2.02 inches (square display)
- **Resolution**: 320 x 386 pixels
- **Density**: 248 DPI (~HDPI bucket)
- **Density Scale**: 1.55x
- **DP Dimensions**: 206 x 249 dp (density-independent pixels)
- **Aspect Ratio**: 160:193 (~0.83, portrait-oriented)
- **Brightness**: 600 nits (excellent outdoor visibility)
- **Refresh Rate**: 60 Hz (smooth animations)
- **Touch**: Multi-touch with rotary crown support

---

## 📐 Layout Guidelines

### Safe Zones & Margins
- **Screen Margins**: 16dp from all edges
- **Corner Safe Zone**: 24-32dp radius to prevent clipping
- **Usable Content Area**: ~174dp wide (after margins)
- **Usable Height**: ~217dp (after margins)

### Touch Targets
- **Minimum Touch Target**: 48dp (~75px) - absolute minimum
- **Optimal Touch Target**: 56-64dp - recommended for primary actions
- **Why Larger?**: Wrist-based interaction requires more generous touch areas

### Component Sizing
| Component | Size (dp) | Pixels | Use Case |
|-----------|-----------|---------|----------|
| Small Icon | 24 | ~37px | Status indicators, badges |
| Medium Icon | 32 | ~50px | Navigation, actions |
| Large Icon | 48 | ~75px | Primary features, hero elements |
| List Item | 56-80 | 87-124px | Scrollable lists |
| Button Height | 48-56 | 75-87px | Full-width buttons |
| Header/Footer | 56 | 87px | App bars |

### Spacing System
- **Small (8dp)**: Between related items in a group
- **Medium (16dp)**: Between sections or cards
- **Large (24dp)**: Between major components

---

## 🎨 Typography Scale (Watch-Optimized)

```typescript
Hero:     24px / 28px line-height / 700 weight
Title:    18px / 24px / 600
Subtitle: 14px / 20px / 500
Body:     14px / 20px / 400
Caption:  12px / 16px / 400
Label:    10px / 14px / 500
```

---

## 🏗️ Layout Patterns

### 1. Full Screen with Header & Content
```
Header: 56dp
Content: 193dp (scrollable)
Total: 249dp
```

### 2. Header + Content + Footer
```
Header: 56dp
Content: 137dp (scrollable)
Footer: 56dp
Total: 249dp
```

### 3. List View
```
Item Height: 64dp
Visible Items: ~3.5 items at once
Enable vertical scrolling
```

---

## 🎯 Design Principles for Watch UI

### 1. **Glanceable Information**
- Show key information immediately
- Minimize text, maximize icons
- Use large, readable typography

### 2. **Easy Touch Targets**
- All interactive elements ≥ 48dp
- Primary actions should be 56dp
- Provide visual feedback on touch

### 3. **Efficient Scrolling**
- Keep lists short and scannable
- Use chunking for long content
- Enable swipe gestures

### 4. **Battery-Conscious**
- Dark themes reduce power consumption (AMOLED)
- Minimize animations
- Optimize refresh rates

### 5. **Wrist-Friendly Interaction**
- Design for one-handed use
- Place important actions within easy reach
- Support rotary crown navigation

---

## 📁 Project Structure

```
LuxegenieWatch/
├── src/
│   ├── components/          # Reusable UI components
│   ├── screens/            # App screens
│   ├── constants/
│   │   ├── theme.ts        # Colors, spacing, fonts
│   │   └── watchLayout.ts  # Fire-Boltt specific configs
│   └── utils/              # Helper functions
├── App.tsx                 # Main app entry
├── tailwind.config.js      # Tailwind configuration
└── BUILD_AND_RUN.md       # Build instructions
```

---

## 🚀 Quick Start

### Prerequisites
1. Fire-Boltt Dream emulator or device
2. Android Studio with emulator
3. Node.js & npm

### Build & Run
```bash
# Start Metro bundler
npm start

# In another terminal
cd android && ./gradlew assembleDebug && cd ..
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.luxegeniewatch/.MainActivity
```

---

## 🎨 Design Tokens

### Colors
- Primary: Blue (#3b82f6)
- Luxury Gold: #D4AF37
- Dark Background: #111827
- Surface: #1f2937

### Spacing
- xs: 4dp
- sm: 8dp
- md: 16dp
- lg: 24dp
- xl: 32dp

### Border Radius
- sm: 8dp
- md: 12dp
- lg: 16dp
- watch: 24dp (corner safe zone)

---

## 📱 Platform Optimization

### Android Wear OS Considerations
- Material Design for Wear guidelines
- Swipe-to-dismiss gestures
- Always-on display support
- Complications support

### Performance
- Target 60fps animations
- Optimize image assets (use WebP)
- Lazy load content
- Minimize re-renders

---

## 🔧 Development Tips

1. **Test on Real Device**: Emulator behavior may differ from actual watch
2. **Check Different Lighting**: Test UI in bright outdoor conditions (600 nits)
3. **Validate Touch Targets**: Use layout bounds to verify touch areas
4. **Profile Performance**: Watch apps must be lightweight
5. **Battery Testing**: Monitor power consumption

---

## 📚 Resources

- [Fire-Boltt Dream Specs](https://www.fire-boltt.com/)
- [Android Wear Design Guidelines](https://developer.android.com/training/wearables/design)
- [Material Design for Wear](https://m3.material.io/foundations/design-for-wearables)
- [NativeWind Documentation](https://www.nativewind.dev/)

---

## 📝 Notes

- All measurements are in **dp (density-independent pixels)** unless specified
- Design for **portrait orientation** (160:193 aspect ratio)
- Always test with **actual wrist movements** to validate UX
- Keep UI **simple and focused** - this is a watch, not a phone!

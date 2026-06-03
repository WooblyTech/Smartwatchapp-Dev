# Build and Run Commands for LuxegenieWatch

## Prerequisites
Make sure the Android emulator is running:
```bash
emulator -avd Firebolt_Dream &
# Wait 10-15 seconds for emulator to start, then verify:
adb devices
```

## Option 1: Quick Build & Install (Recommended)
```bash
# Navigate to project root
cd /Users/shubham/Development/LuxegenieWatch/LuxegenieWatch

# Start Metro bundler (in a separate terminal or background)
npm start

# In another terminal, build and install:
cd android && ./gradlew assembleDebug && cd .. && \
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && \
adb shell am start -n com.luxegeniewatch/.MainActivity
```

## Option 2: One-Line Command
```bash
cd /Users/shubham/Development/LuxegenieWatch/LuxegenieWatch && \
cd android && ./gradlew assembleDebug && cd .. && \
adb install -r android/app/build/outputs/apk/debug/app-debug.apk && \
adb shell am start -n com.luxegeniewatch/.MainActivity
```

## Option 3: Clean Build
```bash
cd /Users/shubham/Development/LuxegenieWatch/LuxegenieWatch

# Clean previous builds
cd android && ./gradlew clean && cd ..

# Build APK
cd android && ./gradlew assembleDebug && cd ..

# Install and launch
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.luxegeniewatch/.MainActivity
```

## Option 4: React Native CLI (may hang at 98%)
```bash
cd /Users/shubham/Development/LuxegenieWatch/LuxegenieWatch
npm run android
```

## Useful Commands

### Reload the app (after code changes)
```bash
# Method 1: Double tap R in the emulator
adb shell input keyevent KEYCODE_R && adb shell input keyevent KEYCODE_R

# Method 2: Open dev menu
adb shell input keyevent 82
```

### Uninstall app
```bash
adb uninstall com.luxegeniewatch
```

### Check connected devices
```bash
adb devices
```

### View logs
```bash
adb logcat | grep ReactNative
```

### Kill Metro bundler
```bash
lsof -ti:8081 | xargs kill -9
```

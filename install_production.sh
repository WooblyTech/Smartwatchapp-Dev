#!/bin/bash

# Production APK Installation Script
# LuxeGenie SmartWatch App

echo "🏪 LuxeGenie SmartWatch - Production APK Installation"
echo "====================================================="

APK_PATH="android/app/build/outputs/apk/release/app-release.apk"
APP_PACKAGE="com.luxegeniewatch"

# Check if APK exists
if [ ! -f "$APK_PATH" ]; then
    echo "❌ Error: Release APK not found at $APK_PATH"
    echo "📋 Run './android/gradlew assembleRelease -p android' first"
    exit 1
fi

# Show APK info
echo "📱 APK Information:"
echo "   Path: $APK_PATH"
echo "   Size: $(du -h "$APK_PATH" | cut -f1)"
echo "   Package: $APP_PACKAGE"
echo ""

# Check connected devices
echo "🔍 Checking connected devices..."
DEVICES=$(adb devices | grep -v "List of devices" | grep "device$" | wc -l)

if [ $DEVICES -eq 0 ]; then
    echo "❌ No devices connected!"
    echo ""
    echo "📋 To install on a real device:"
    echo "   1. Enable Developer Options on your Android device"
    echo "   2. Enable USB Debugging"
    echo "   3. Connect device via USB"
    echo "   4. Run this script again"
    echo ""
    echo "📋 Alternative: Copy APK to device and install manually"
    echo "   APK Location: $APK_PATH"
    exit 1
fi

echo "✅ Found $DEVICES connected device(s)"
adb devices
echo ""

# Uninstall previous version if exists
echo "🗑️  Uninstalling previous version (if exists)..."
adb uninstall $APP_PACKAGE 2>/dev/null
echo ""

# Install APK
echo "📲 Installing production APK..."
if adb install "$APK_PATH"; then
    echo "✅ Installation successful!"
    echo ""
    echo "🚀 App installed successfully!"
    echo "   Package: $APP_PACKAGE"
    echo "   Version: 1.0.0"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Find 'LuxegenieWatch' on your device"
    echo "   2. Launch the app"
    echo "   3. Test push notifications"
    echo "   4. Verify Firebase Cloud Messaging"
else
    echo "❌ Installation failed!"
    echo ""
    echo "🔧 Troubleshooting:"
    echo "   1. Check USB debugging is enabled"
    echo "   2. Allow installation from unknown sources"
    echo "   3. Ensure device is unlocked"
    echo "   4. Try: adb kill-server && adb start-server"
fi
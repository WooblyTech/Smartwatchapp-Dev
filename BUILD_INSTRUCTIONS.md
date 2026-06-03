# 🚀 Complete Build Guide for LuxegenieWatch

## ⚠️ Prerequisites Setup

### 1. Install Java Development Kit (JDK)
You need JDK 17 or 11 for React Native Android development.

**Download JDK:**
- [Microsoft Build of OpenJDK 17](https://learn.microsoft.com/en-us/java/openjdk/download)
- Or [Oracle JDK 17](https://www.oracle.com/java/technologies/downloads/)

**After Installation:**
1. Set JAVA_HOME environment variable:
   - Open System Properties → Advanced → Environment Variables
   - Add new System Variable:
     - Variable name: `JAVA_HOME`
     - Variable value: `C:\Program Files\Java\jdk-17` (or your JDK installation path)
   - Add to Path: `%JAVA_HOME%\bin`

2. Verify installation:
   ```powershell
   java -version
   javac -version
   ```

### 2. Install Android Studio & SDK

**Download:** [Android Studio](https://developer.android.com/studio)

**After Installation:**
1. Open Android Studio
2. Go to: Settings → Appearance & Behavior → System Settings → Android SDK
3. Install:
   - ✅ Android SDK Platform 34 (Android 14)
   - ✅ Android SDK Build-Tools 34.0.0
   - ✅ Android Emulator
   - ✅ Android SDK Platform-Tools

4. Set ANDROID_HOME environment variable:
   - Open System Properties → Advanced → Environment Variables
   - Add new System Variable:
     - Variable name: `ANDROID_HOME`
     - Variable value: `C:\Users\YourUsername\AppData\Local\Android\Sdk`
   - Add to Path:
     - `%ANDROID_HOME%\platform-tools`
     - `%ANDROID_HOME%\emulator`
     - `%ANDROID_HOME%\tools\bin`

5. Verify installation:
   ```powershell
   adb --version
   ```

### 3. Node.js & Dependencies
✅ You already have Node.js v25.1.0 installed!

---

## 📝 Configuration Steps

### Step 1: Configure Environment Variables

Your `.env` file has been created. Update it with your actual values:

```env
API_BASE_URL=https://ck2brj3c-8080.inc1.devtunnels.ms/api/v1
PUSHER_BEAMS_INSTANCE_ID=your-pusher-beams-instance-id
```

**Action Required:**
- Replace `your-pusher-beams-instance-id` with your actual Pusher Beams instance ID

### Step 2: Configure JWT Token

Open `src/services/api.ts` and update line 11:

```typescript
const DEFAULT_JWT_TOKEN = 'your-actual-jwt-token-here';
```

**Get JWT Token from your backend team!**

See `JWT_CONFIGURATION.md` for detailed instructions.

---

## 🔨 Build Commands

### Option 1: Quick Build (Recommended for Development)

#### **1. Install Dependencies**
```powershell
npm install
```

#### **2. Start Metro Bundler** (Keep this running in a separate terminal)
```powershell
npm start
```

#### **3. Build & Run on Android** (In a new terminal)
```powershell
npm run android
```

This will:
- Build the Android APK
- Install it on connected device/emulator
- Start the app automatically

---

### Option 2: Manual Build Steps

#### **1. Install Dependencies**
```powershell
cd d:\Woobly\Smartwatchapp
npm install
```

#### **2. Clean Build (if needed)**
```powershell
cd android
.\gradlew clean
cd ..
```

#### **3. Build APK**
```powershell
cd android
.\gradlew assembleDebug
cd ..
```

The APK will be generated at:
`android\app\build\outputs\apk\debug\app-debug.apk`

#### **4. Install on Device/Emulator**
```powershell
adb install -r android\app\build\outputs\apk\debug\app-debug.apk
```

#### **5. Launch App**
```powershell
adb shell am start -n com.luxegeniewatch/.MainActivity
```

---

### Option 3: Release Build (Production)

#### **1. Generate Release APK**
```powershell
cd android
.\gradlew assembleRelease
cd ..
```

The release APK will be at:
`android\app\build\outputs\apk\release\app-release.apk`

**Note:** For production release, you need to configure signing keys. See below.

---

## 📱 Device Setup

### Using Android Emulator

**1. Create Virtual Device in Android Studio:**
- Open Android Studio → Device Manager
- Create Device → Select Fire-Boltt Dream specs (if available) or:
  - Screen: 1.85" Round
  - Resolution: 320x385 pixels (approximate)
  - API Level: 30+ (Android 11+)

**2. Start Emulator:**
```powershell
emulator -avd Your_AVD_Name
```

**3. Verify Device:**
```powershell
adb devices
```

### Using Physical Device (Fire-Boltt Dream)

**1. Enable Developer Options on Watch:**
- Go to Settings → About
- Tap Build Number 7 times
- Enable USB Debugging in Developer Options

**2. Connect via USB and verify:**
```powershell
adb devices
```

---

## 🐛 Troubleshooting

### Issue: "java is not recognized"
**Solution:** Install JDK and configure JAVA_HOME (see Prerequisites above)

### Issue: "adb is not recognized"
**Solution:** Install Android SDK and configure ANDROID_HOME (see Prerequisites above)

### Issue: "Metro bundler fails to start"
**Solution:**
```powershell
# Clear cache and restart
npm start -- --reset-cache
```

### Issue: "Build fails with Gradle errors"
**Solution:**
```powershell
# Clean build
cd android
.\gradlew clean
.\gradlew assembleDebug --stacktrace
cd ..
```

### Issue: "Cannot find .env file"
**Solution:** Make sure `.env` file exists in root directory

### Issue: "TypeScript errors"
**Solution:**
```powershell
# Check for errors (doesn't stop build)
npx tsc --noEmit
```

### Issue: "App crashes on launch"
**Solution:**
1. Check if JWT token is configured in `api.ts`
2. Check if API_BASE_URL is correct
3. View logs:
   ```powershell
   adb logcat | Select-String "ReactNative"
   ```

---

## 📦 Build Variants

### Debug Build (Development)
```powershell
cd android
.\gradlew assembleDebug
```
- Includes debugging tools
- Not optimized
- Larger APK size

### Release Build (Production)
```powershell
cd android
.\gradlew assembleRelease
```
- Optimized and minified
- Requires signing configuration
- Smaller APK size

---

## 🔑 Release Signing Configuration

For production release, you need to sign your APK.

**1. Generate Signing Key:**
```powershell
keytool -genkeypair -v -storetype PKCS12 -keystore my-upload-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
```

**2. Configure in `android/gradle.properties`:**
```properties
MYAPP_UPLOAD_STORE_FILE=my-upload-key.keystore
MYAPP_UPLOAD_KEY_ALIAS=my-key-alias
MYAPP_UPLOAD_STORE_PASSWORD=****
MYAPP_UPLOAD_KEY_PASSWORD=****
```

**3. Update `android/app/build.gradle`:**
```gradle
android {
    ...
    signingConfigs {
        release {
            storeFile file(MYAPP_UPLOAD_STORE_FILE)
            storePassword MYAPP_UPLOAD_STORE_PASSWORD
            keyAlias MYAPP_UPLOAD_KEY_ALIAS
            keyPassword MYAPP_UPLOAD_KEY_PASSWORD
        }
    }
    buildTypes {
        release {
            signingConfig signingConfigs.release
            ...
        }
    }
}
```

---

## 📊 Build Checklist

Before building, ensure:

- [ ] Node.js installed (v20+) ✅ You have v25.1.0
- [ ] JDK installed (v11 or v17) ⚠️ **Need to install**
- [ ] Android Studio & SDK installed ⚠️ **Need to verify**
- [ ] JAVA_HOME configured
- [ ] ANDROID_HOME configured
- [ ] `.env` file created ✅ Done
- [ ] API_BASE_URL configured ✅ Done
- [ ] PUSHER_BEAMS_INSTANCE_ID configured ⚠️ **Need to update**
- [ ] JWT token configured in api.ts ⚠️ **Need to update**
- [ ] Dependencies installed (`npm install`)
- [ ] Device/Emulator connected

---

## 🚀 Quick Start (After Prerequisites)

Once all prerequisites are installed:

```powershell
# 1. Install dependencies
npm install

# 2. Start Metro (in terminal 1)
npm start

# 3. Build and run (in terminal 2)
npm run android
```

---

## 📱 Testing the Build

After successful installation:

1. **Check Registration Screen:**
   - Should show "Checking registration..." on launch
   - Should display Android ID if not registered

2. **Test Login:**
   - Enter 2-digit code
   - Should navigate to Dashboard on success

3. **Test Notifications:**
   - Should initialize Pusher Beams
   - Should subscribe to device and restaurant interests

4. **Test Logout:**
   - Should show confirmation
   - Should exit app on success

---

## 🆘 Need Help?

**Common Issues:**
- Check all environment variables are set
- Restart terminals after setting env vars
- Restart Android Studio after SDK installation
- Clear Metro cache if bundler issues occur

**Logs:**
```powershell
# View React Native logs
adb logcat | Select-String "ReactNative"

# View all app logs
adb logcat | Select-String "LuxegenieWatch"
```

**Documentation:**
- See `FLOW_DOCUMENTATION.md` for app flow details
- See `JWT_CONFIGURATION.md` for JWT setup
- See `VERIFICATION_CHECKLIST.md` for testing

---

## ✅ Success Criteria

Build is successful when:
- ✅ APK generated without errors
- ✅ App installs on device/emulator
- ✅ App launches without crashes
- ✅ Registration check screen appears
- ✅ No red error screens

---

**Status:** Ready to build once prerequisites are installed!

**Next Steps:**
1. Install JDK 17
2. Install Android Studio & SDK
3. Configure environment variables
4. Run `npm install`
5. Run `npm run android`

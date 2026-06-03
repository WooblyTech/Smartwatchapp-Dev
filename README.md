# LuxegenieWatch - Smartwatch App

**Restaurant Service Alert System for Fire-Boltt Dream Smartwatch**

A React Native smartwatch application for restaurant service staff to receive and manage customer service notifications in real-time.

---

## 📱 Application Flow

```
App Launch → Registration Check → Login (SignIn) → Dashboard (Notifications) → Logout → Exit
```

### Complete Flow:
1. **Registration Check**: Verify if device is registered in the system
   - Registered → Navigate to Login
   - Not Registered → Display Android ID for registration

2. **Login**: Staff enters 2-digit code to sign in
   - Success → Navigate to Dashboard with notifications

3. **Dashboard**: Display service notifications from Pusher Beams
   - Subscribe to device-specific and restaurant-wide notifications
   - Logout → Exit app (success) or return to Registration (failure)

📖 **[Read Complete Flow Documentation](./FLOW_DOCUMENTATION.md)**

---

## 🚀 Quick Start

### Prerequisites

> **Note**: Make sure you have completed the [React Native Environment Setup](https://reactnative.dev/docs/set-up-your-environment) guide before proceeding.

### Step 1: Configure Environment

Create a `.env` file in the root directory:

```env
API_BASE_URL=https://your-backend-url.com/api/v1
PUSHER_BEAMS_INSTANCE_ID=your-pusher-beams-instance-id
```

### Step 2: Configure JWT Token

⚠️ **IMPORTANT**: Configure JWT authentication token

Open `src/services/api.ts` and update line 11:

```typescript
const DEFAULT_JWT_TOKEN = 'your-actual-jwt-token-here';
```

📖 **[JWT Configuration Guide](./JWT_CONFIGURATION.md)**

### Step 3: Install Dependencies

```bash
# Install Node modules
npm install

# OR using Yarn
yarn install
```

### Step 4: Start Metro

```bash
npm start
# OR
yarn start
```

### Step 5: Build and Run

#### Android (Fire-Boltt Dream)

```bash
npm run android
# OR
yarn android
```

#### iOS

```bash
# First time only - install CocoaPods
bundle install

# Install iOS dependencies
bundle exec pod install

# Run the app
npm run ios
# OR
yarn ios
```

---

## 📚 Documentation

| Document | Description |
|----------|-------------|
| [FLOW_DOCUMENTATION.md](./FLOW_DOCUMENTATION.md) | Complete application flow, API integration, Pusher Beams setup |
| [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) | All changes made, verification checklist |
| [JWT_CONFIGURATION.md](./JWT_CONFIGURATION.md) | JWT authentication setup guide |
| [BUILD_AND_RUN.md](./BUILD_AND_RUN.md) | Detailed build instructions |
| [WATCH_DESIGN_GUIDE.md](./WATCH_DESIGN_GUIDE.md) | UI/UX design specifications |

---

## 🏗️ Project Structure

```
smartwatchapp/
├── src/
│   ├── screens/
│   │   ├── RegistrationCheckScreen.tsx    # Check device registration
│   │   ├── LoginScreen.tsx                 # 2-digit code login
│   │   └── DashboardScreen.tsx            # Notifications display
│   ├── services/
│   │   ├── api.ts                         # API service with JWT auth
│   │   └── pusherBeams.ts                 # Push notifications
│   ├── utils/
│   │   └── deviceUtils.ts                 # Get Android ID
│   └── types/
│       ├── index.ts                       # Type definitions
│       └── env.d.ts                       # Environment variables
├── android/                               # Android native code
├── ios/                                   # iOS native code
├── .env.example                           # Environment template
└── App.tsx                               # Root component
```

---

## 🔌 API Integration

### Authentication
All API endpoints require JWT authentication:
```
Authorization: Bearer {jwt-token}
```

### Endpoints

#### 1. Check Registration
```http
POST /smartwatch/registration/check-registration
Content-Type: application/json
Authorization: Bearer {jwt-token}

{
  "android_id": "unique-device-android-id"
}
```

#### 2. Login
```http
POST /smartwatch/registration/login
Content-Type: application/json
Authorization: Bearer {jwt-token}

{
  "android_id": "unique-device-android-id",
  "server_code": "12"
}
```

#### 3. Logout
```http
POST /smartwatch/registration/logout
Content-Type: application/json
Authorization: Bearer {jwt-token}

{
  "android_id": "unique-device-android-id"
}
```

---

## 🔔 Pusher Beams Integration

### Subscription Format

```typescript
// Subscribe to device-specific notifications
PushNotifications.addDeviceInterest(`device-${androidId}`);

// Subscribe to restaurant-wide notifications  
PushNotifications.addDeviceInterest(`restaurant-${restaurantId}`);
```

### Example
- Device: `device-abc123xyz456`
- Restaurant: `restaurant-456`

---

## 🧪 Testing Checklist

### Registration Check
- [ ] Shows loading state on app launch
- [ ] Displays Android ID if not registered
- [ ] Navigates to Login if registered
- [ ] Retry button works on errors

### Login
- [ ] Auto-focuses first digit
- [ ] Auto-advances between inputs
- [ ] Auto-submits with 2 digits
- [ ] Shows errors for invalid codes
- [ ] Navigates to Dashboard on success

### Dashboard
- [ ] Subscribes to device notifications
- [ ] Subscribes to restaurant notifications
- [ ] Displays notification list
- [ ] Receives push notifications
- [ ] Logout exits app (on success)
- [ ] Logout returns to Registration (on failure)

---

## 🛠️ Development

### TypeScript Check
```bash
npx tsc --noEmit
```

### Linting
```bash
npm run lint
# OR
yarn lint
```

### Testing
```bash
npm test
# OR
yarn test
```

---

## 📦 Dependencies

### Core
- React Native
- TypeScript
- React Navigation

### State & Storage
- AsyncStorage

### API & Authentication
- Axios
- JWT Authentication

### Push Notifications
- Pusher Beams

### UI
- NativeWind (Tailwind CSS)

---

## 🔧 Configuration Checklist

Before running the app:

- [ ] Created `.env` file with API_BASE_URL and PUSHER_BEAMS_INSTANCE_ID
- [ ] Updated JWT token in `src/services/api.ts`
- [ ] Installed all dependencies (`npm install`)
- [ ] Verified backend API endpoints are accessible
- [ ] Confirmed Pusher Beams instance is configured
- [ ] Built and tested on Fire-Boltt Dream device

---

## 🚨 Troubleshooting

### "401 Unauthorized" errors
- Check JWT token is correct in `api.ts`
- Verify token hasn't expired
- Confirm backend JWT validation

### "Registration check failed"
- Verify API_BASE_URL is correct
- Check network connectivity
- Verify device can reach backend

### Pusher notifications not received
- Verify PUSHER_BEAMS_INSTANCE_ID is correct
- Check subscription format matches
- Verify backend is sending to correct interests

### App won't build
- Clear cache: `npm start -- --reset-cache`
- Clean build: `cd android && ./gradlew clean`
- Reinstall dependencies: `rm -rf node_modules && npm install`

---

## 👥 Team

**Developed by**: Woobly Private Limited

---

## 📄 License

[Add your license here]

---

## 🚀 Next Steps

1. Configure environment variables
2. Set up JWT authentication  
3. Test on Fire-Boltt Dream device
4. Configure Pusher Beams notifications
5. Deploy to production

**Need help? Check the documentation files or contact the development team.**

For more information, please visit [CocoaPods Getting Started guide](https://guides.cocoapods.org/using/getting-started.html).

```sh
# Using npm
npm run ios

# OR using Yarn
yarn ios
```

If everything is set up correctly, you should see your new app running in the Android Emulator, iOS Simulator, or your connected device.

This is one way to run your app — you can also build it directly from Android Studio or Xcode.

## Step 3: Modify your app

Now that you have successfully run the app, let's make changes!

Open `App.tsx` in your text editor of choice and make some changes. When you save, your app will automatically update and reflect these changes — this is powered by [Fast Refresh](https://reactnative.dev/docs/fast-refresh).

When you want to forcefully reload, for example to reset the state of your app, you can perform a full reload:

- **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Dev Menu**, accessed via <kbd>Ctrl</kbd> + <kbd>M</kbd> (Windows/Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (macOS).
- **iOS**: Press <kbd>R</kbd> in iOS Simulator.

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [docs](https://reactnative.dev/docs/getting-started).

# Troubleshooting

If you're having issues getting the above steps to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.

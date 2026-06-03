# Smartwatch App Flow Documentation

## Overview
This document describes the complete flow of the LuxegenieWatch smartwatch application, including screen navigation, API integration, and Pusher Beams notifications.

## Application Flow

### 1. App Launch → Registration Check Screen
**Screen**: `RegistrationCheckScreen.tsx`

**Purpose**: Check if the smartwatch device is registered in the backend system.

**Process**:
1. App opens and displays "Checking registration..." message
2. Gets the device's Android ID using `getAndroidId()`
3. Calls API: `POST /smartwatch/registration/check-registration`
   ```json
   {
     "android_id": "unique-device-android-id"
   }
   ```

**Possible Outcomes**:
- **Device is Registered (200 response)**:
  - Shows "Smartwatch registered!" message
  - Navigates to Login Screen (SignIn Screen)
  - Passes `androidId` and `smartwatchData` to next screen
  
- **Device is NOT Registered (404 response)**:
  - Shows "Smartwatch not registered" message
  - Displays the Android ID on screen
  - Shows message: "Please contact Woobly Private Limited for Watch Registration"
  - Provides "Retry" button to check again

- **Connection Error**:
  - Shows "Connection error. Please try again."
  - Displays Android ID
  - Provides "Retry" button

---

### 2. Login Screen (SignIn Screen)
**Screen**: `LoginScreen.tsx`

**Purpose**: Server staff enters a 2-digit code to login the smartwatch.

**Process**:
1. Displays two input boxes for 2-digit code entry
2. Auto-focuses first digit input
3. When digit is entered, auto-focuses next digit
4. When both digits entered, auto-submits login request
5. Calls API: `POST /smartwatch/registration/login`
   ```json
   {
     "android_id": "unique-device-android-id",
     "server_code": "12"  // 2-digit code
   }
   ```

**Success Response (200)**:
```json
{
  "success": true,
  "message": "Smartwatch logged in successfully",
  "smartwatch": {
    "smartwatch_id": 123,
    "restaurant_id": 456,
    "android_id": "unique-device-android-id",
    "server_code": "12",
    "fcm_token": "firebase-token",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**On Success**:
- Saves `server_code` and `android_id` to AsyncStorage
- Navigates to Dashboard Screen (Notifications Screen)
- Passes `smartwatchData`, `serverCode`, and `androidId` to next screen

**Error Responses**:
- **400**: "Invalid request" - Missing android_id or server_code
- **404**: "Invalid server code" - Smartwatch not found
- **Other**: "Connection error"

**Features**:
- Auto-submit when both digits entered
- Clear button to reset inputs
- Back button to return to Registration Check
- Number-only keyboard input
- Visual feedback during loading

---

### 3. Dashboard Screen (Notifications Screen)
**Screen**: `DashboardScreen.tsx`

**Purpose**: Display service call notifications and handle logout.

**Initialization Process**:
1. Initializes Pusher Beams for push notifications
2. Subscribes to device-specific notifications: `device-{androidId}`
3. Subscribes to restaurant-wide notifications: `restaurant-{restaurantId}`
4. Listens for incoming notifications
5. Displays list of active notifications

**Pusher Beams Integration**:
```typescript
// Subscribe to device-specific notifications
const androidId = getAndroidId();
PushNotifications.addDeviceInterest(`device-${androidId}`);

// Subscribe to restaurant-wide notifications
const restaurantId = smartwatch.restaurant_id;
PushNotifications.addDeviceInterest(`restaurant-${restaurantId}`);
```

**Notification Display**:
- Shows notifications in a scrollable list
- Each notification shows:
  - Message content
  - Table number
  - Time received
  - Type indicator (urgent/normal/info)
- Tapping notification shows details in alert dialog

**Logout Process**:
1. User presses "Logout" button
2. Shows confirmation alert: "Are you sure you want to logout?"
3. On confirmation, calls API: `POST /smartwatch/registration/logout`
   ```json
   {
     "android_id": "unique-device-android-id"
   }
   ```

**Logout Success Response (200)**:
```json
{
  "success": true,
  "message": "Smartwatch logged out successfully",
  "smartwatch": {
    "smartwatch_id": 123,
    "restaurant_id": 456,
    "android_id": "unique-device-android-id",
    "server_code": null,  // Cleared
    "fcm_token": "firebase-token",
    "created_at": "timestamp",
    "updated_at": "timestamp"
  }
}
```

**Logout Outcomes**:
- **Success**: 
  - Clears Pusher Beams subscriptions
  - Clears `server_code` and `android_id` from AsyncStorage
  - **Exits/Closes the app** using `BackHandler.exitApp()`
  
- **Failure**:
  - Clears local storage
  - **Navigates to Registration Check Screen**
  - Shows error alert

---

## API Endpoints Summary

### Base URL
Configure in `.env` file:
```
API_BASE_URL=https://your-backend-url.com/api/v1
```

### Authentication
All API endpoints require JWT authentication:
```
Authorization: Bearer {jwt-token}
```

Configure the JWT token in `src/services/api.ts` (DEFAULT_JWT_TOKEN constant).

### Endpoints

1. **Check Registration**
   - **Endpoint**: `POST /smartwatch/registration/check-registration`
   - **Auth**: Required (JWT Token)
   - **Purpose**: Check if smartwatch is registered

2. **Login**
   - **Endpoint**: `POST /smartwatch/registration/login`
   - **Auth**: Required (JWT Token)
   - **Purpose**: Log in smartwatch with server code

3. **Logout**
   - **Endpoint**: `POST /smartwatch/registration/logout`
   - **Auth**: Required (JWT Token)
   - **Purpose**: Log out smartwatch (clears server_code)

---

## Data Flow & Storage

### AsyncStorage Keys
- `jwt_token`: JWT authentication token (managed by API service)
- `server_code`: 2-digit server login code (saved on login, cleared on logout)
- `android_id`: Device's unique Android ID (saved on login, cleared on logout)

### Data Passed Between Screens

**RegistrationCheck → Login**:
```typescript
{
  androidId: string,
  smartwatchData: {
    smartwatch_id: number,
    restaurant_id: number,
    android_id: string,
    server_code: string | null,
    fcm_token: string,
    created_at: string,
    updated_at: string
  }
}
```

**Login → Dashboard**:
```typescript
{
  smartwatchData: SmartWatchData,
  serverCode: string,
  androidId: string
}
```

---

## Pusher Beams Integration

### Configuration
Configure in `.env` file:
```
PUSHER_BEAMS_INSTANCE_ID=your-instance-id
```

### Subscription Format
1. **Device-specific**: `device-{androidId}`
   - Example: `device-abc123xyz456`
   - Receives notifications for this specific smartwatch

2. **Restaurant-wide**: `restaurant-{restaurantId}`
   - Example: `restaurant-456`
   - Receives notifications for all devices in the restaurant

### Implementation
```kotlin
// In your backend or native Android code:
val androidId = getAndroidId()
PushNotifications.addDeviceInterest("device-$androidId")

val restaurantId = smartwatch.restaurant_id
PushNotifications.addDeviceInterest("restaurant-$restaurantId")
```

---

## Navigation Rules

1. **Disable Back Gestures**: All screens have `gestureEnabled: false` to prevent accidental navigation
2. **Use Replace Navigation**: Always use `navigation.replace()` instead of `navigate()` to prevent stack buildup
3. **No Back Button**: Dashboard screen has no back button to prevent returning to login
4. **Clean Exit**: Logout closes the app entirely (on success) or returns to registration check (on failure)

---

## Error Handling

### API Errors
- **401 Unauthorized**: Clears JWT token and stored data
- **404 Not Found**: Shows appropriate message (device not registered, invalid code)
- **400 Bad Request**: Shows "Invalid request" message
- **Network Errors**: Shows "Connection error" message
- **Timeout**: 10 second timeout on all requests

### User Feedback
- Loading indicators during API calls
- Error messages displayed in red
- Success confirmations with delays for better UX
- Alert dialogs for important actions (logout confirmation)

---

## Testing Checklist

### Registration Check Screen
- [ ] Shows loading state on app launch
- [ ] Correctly displays Android ID
- [ ] Navigates to Login on registered device
- [ ] Shows registration message on unregistered device
- [ ] Retry button works on error
- [ ] Handles network errors gracefully

### Login Screen
- [ ] Auto-focuses first digit
- [ ] Accepts only numbers
- [ ] Auto-advances to second digit
- [ ] Auto-submits with 2 digits
- [ ] Shows error for invalid codes
- [ ] Navigates to Dashboard on success
- [ ] Clear button resets inputs
- [ ] Handles network errors

### Dashboard Screen
- [ ] Initializes Pusher Beams
- [ ] Subscribes to device interest
- [ ] Subscribes to restaurant interest
- [ ] Displays notifications list
- [ ] Receives push notifications
- [ ] Logout button shows confirmation
- [ ] Successful logout exits app
- [ ] Failed logout returns to Registration Check
- [ ] Clears subscriptions on logout

---

## Configuration Files

### .env (create this file)
```env
API_BASE_URL=https://your-backend-url.com/api/v1
PUSHER_BEAMS_INSTANCE_ID=your-pusher-beams-instance-id
```

### src/services/api.ts
```typescript
// Configure your JWT token here
const DEFAULT_JWT_TOKEN = 'your-smartwatch-jwt-token';
```

---

## Development Notes

1. **JWT Token**: The API requires JWT authentication. Set the `DEFAULT_JWT_TOKEN` in `api.ts` based on your backend setup.

2. **Android ID**: The app uses the device's Android ID as a unique identifier. Make sure this is properly configured in the native Android module.

3. **Pusher Beams**: Requires native Android configuration. See `android/app/src/main/java/com/luxegeniewatch/` for implementation.

4. **Environment Variables**: Uses `react-native-dotenv` for environment variable management. Create a `.env` file based on `.env.example`.

5. **TypeScript**: All screens and services are fully typed. See `src/types/` for type definitions.

---

## Future Enhancements

1. **Offline Support**: Cache notifications locally when offline
2. **Notification Actions**: Add quick actions (acknowledge, complete) from notification list
3. **Sound/Vibration**: Add alerts for urgent notifications
4. **Analytics**: Track login/logout events and notification response times
5. **Multi-language**: Add internationalization support

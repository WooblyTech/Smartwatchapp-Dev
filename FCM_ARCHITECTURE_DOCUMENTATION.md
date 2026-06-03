# FCM Architecture & Server Integration Documentation

## Table of Contents
1. [Overview](#overview)
2. [System Architecture](#system-architecture)
3. [Client-Side Implementation](#client-side-implementation)
4. [Server-Side Implementation](#server-side-implementation)
5. [Complete Message Flow](#complete-message-flow)
6. [Topic-Based Messaging](#topic-based-messaging)
7. [Notification Handling & Reliability](#notification-handling--reliability)
8. [API Endpoints](#api-endpoints)
9. [Configuration & Setup](#configuration--setup)
10. [Testing & Troubleshooting](#testing--troubleshooting)

---

## Overview

The LuxegenieWatch smartwatch app uses **Firebase Cloud Messaging (FCM)** as a replacement for Pusher Beams to deliver real-time push notifications. FCM provides:

- **Reliable message delivery** even when the app is in background or closed
- **Topic-based messaging** for broadcast notifications (by restaurant, device, or custom topics)
- **Device-specific messaging** using FCM tokens
- **High-priority delivery** with guaranteed notification display
- **Zero-cost** message delivery at scale

### Key Benefits Over Pusher Beams:
✅ Direct integration with Google Play Services (built-in on Android)
✅ No additional SDKs or subscriptions needed
✅ Better battery optimization handling
✅ More granular priority/reliability controls
✅ Free tier includes unlimited messages

---

## System Architecture

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                         BACKEND SERVER                               │
│                                                                       │
│  ┌──────────────┐         ┌──────────────────────┐                 │
│  │ Firebase     │         │ Node.js/Express      │                 │
│  │ Admin SDK    │◄────────│ Application Server   │                 │
│  │ (v11+)       │         │ (REST API)           │                 │
│  └──────────────┘         └──────────────────────┘                 │
│         │                          ▲                                │
│         │                          │                                │
│  Send to FCM API                   │                                │
│    (via Admin SDK)              Store FCM tokens                    │
│         │                       Update registrations               │
│         │                       Database (MySQL/PostgreSQL)        │
│         ▼                                                            │
└─────────────────────────────────────────────────────────────────────┘
                                  │
                  ┌───────────────┼───────────────┐
                  │               │               │
        ┌─────────▼────────┐      │      ┌────────▼──────────┐
        │ FCM TOPIC        │      │      │ FCM TOPIC          │
        │ Broadcast        │      │      │ Broadcast          │
        │                  │      │      │                    │
        │ restaurant-{id}  │      │      │ device-{androidId} │
        └──────────────────┘      │      └────────────────────┘
                                  │
                    ┌─────────────▼──────────────┐
                    │   Google FCM Service       │
                    │   (cloud.google.com/      │
                    │    messaging)             │
                    └──────────────────────────┘
                           ▲    ▲    ▲
                           │    │    │
                ┌──────────┼────┼────┼──────────┐
                │          │    │    │          │
        ┌───────▼─────┐ ┌──┴──┐ ┌───┴──┐ ┌────┴─────┐
        │  SMARTWATCH │ │  ..  │ │ ..   │ │ SMARTWATCH
        │  Device 1   │ │      │ │      │ │ Device N
        │  Android    │ │      │ │      │ │ Android
        │             │ │      │ │      │ │
        │ ┌─────────┐ │ │      │ │      │ │
        │ │  App    │ │ │      │ │      │ │
        │ │  FCM    │ │ │      │ │      │ │
        │ │Service  │ │ │      │ │      │ │
        │ └─────────┘ │ │      │ │      │ │
        │             │ │      │ │      │ │
        └─────────────┘ └──────┘ └──────┘ └──────────┘
```

### Components

1. **Backend Server**
   - Node.js/Express REST API
   - Firebase Admin SDK
   - Database (MySQL/PostgreSQL)

2. **Firebase Cloud Messaging (FCM)**
   - Google-managed service
   - Handles message routing and delivery
   - Manages device subscriptions

3. **Smartwatch App**
   - React Native mobile app
   - FCMService wrapper
   - Notification handlers
   - UI for displaying notifications

---

## Client-Side Implementation

### 1. FCMService Class

**Location:** [src/services/fcmService.ts](src/services/fcmService.ts)

The `FCMService` is a TypeScript wrapper around the native Firebase Messaging module that provides:

#### Key Methods:

```typescript
// Get FCM token for this device
async getToken(): Promise<string>
// Returns: unique FCM token for this device
// Use: Send to server during registration

// Subscribe to topic
async subscribeToTopic(topic: string): Promise<void>
// Topics: "restaurant-{id}", "device-{androidId}", custom topics

// Subscribe to device-specific notifications
async subscribeToDevice(androidId: string): Promise<void>
// Format: device-{androidId}

// Subscribe to restaurant-wide notifications
async subscribeToRestaurant(restaurantId: number): Promise<void>
// Format: restaurant-{restaurantId}

// Listen to incoming notifications
onNotificationReceived(callback: (notification) => void)
// Fired when notification arrives (foreground & background)

// Get pending notification from killed state
async consumePendingNotification(): Promise<any | null>
// Handles notifications that arrived while app was closed

// Clear all subscriptions
async clearAllTopics(): Promise<void>
// Called on logout to clean up
```

#### Initialization Flow:

```typescript
// In App.tsx (root component)
useEffect(() => {
  const unsubscribe = FCMService.onNotificationReceived((notification) => {
    console.log('Notification received:', notification);
    // Pass to DashboardScreen handler
  });

  return () => {
    unsubscribe(); // Cleanup listener
  };
}, []);
```

### 2. API Service Integration

**Location:** [src/services/api.ts](src/services/api.ts)

The `ApiService` handles all server communication for FCM-related operations:

#### Key FCM-Related Endpoints:

```typescript
// User logs in and provides FCM token
async login(androidId: string, serverCode: string, fcm_token?: string)
// POST /smartwatch/registration/login
// Body: { android_id, server_code, fcm_token }

// Update FCM token (if changed)
async updateFcmToken(androidId: string, fcm_token: string)
// POST /smartwatch/update-fcm-token
// Body: { android_id, fcm_token }

// Register device for FCM with topics
async registerFcmDevice(androidId: string, fcm_token: string, restaurantId?: number)
// POST /smartwatch/fcm/register-device
// Body: {
//   android_id,
//   fcm_token,
//   restaurant_id,
//   topics: ["hello", "device-{androidId}", "restaurant-{restaurantId}"]
// }

// Send test notification
async sendTestNotification(androidId: string)
// POST /smartwatch/fcm/test-notification
// Body: { android_id }
```

### 3. App Initialization Flow

**Location:** [App.tsx](App.tsx) → [RegistrationCheckScreen.tsx](src/screens/RegistrationCheckScreen.tsx) → [LoginScreen.tsx](src/screens/LoginScreen.tsx)

```
┌─────────────────────────────────────────────────┐
│     App Component (App.tsx)                     │
│                                                  │
│  1. Setup FCMService listener                  │
│  2. Navigate to RegistrationCheckScreen         │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  RegistrationCheckScreen                        │
│                                                  │
│  1. Check if device has android_id stored      │
│  2. Get FCM token via FCMService.getToken()    │
│  3. Call API: /smartwatch/registration/       │
│     check-registration                          │
│  4. If registered → Go to Login                │
│  5. If not → Display Android ID for setup      │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  LoginScreen                                    │
│                                                  │
│  1. User enters 2-digit server code            │
│  2. Call API: /smartwatch/registration/login   │
│     with: android_id, server_code, fcm_token   │
│  3. Server validates and registers device      │
│  4. Subscribe to topics:                       │
│     - "hello"                                   │
│     - "device-{androidId}"                     │
│     - "restaurant-{restaurantId}"              │
│  5. Navigate to DashboardScreen on success     │
└─────────────────────────────────────────────────┘
                        │
                        ▼
┌─────────────────────────────────────────────────┐
│  DashboardScreen                                │
│                                                  │
│  1. Listen for notifications                   │
│  2. Trigger vibration & screen wake            │
│  3. Display notifications in UI                │
│  4. Handle notification actions                │
└─────────────────────────────────────────────────┘
```

---

## Server-Side Implementation

### 1. Backend Architecture Requirements

#### Database Schema

```sql
-- Add FCM fields to smartwatches table
ALTER TABLE smartwatches ADD COLUMN fcm_token VARCHAR(255);
ALTER TABLE smartwatches ADD COLUMN fcm_topics JSON;
ALTER TABLE smartwatches ADD COLUMN fcm_registered_at TIMESTAMP;

-- Or create dedicated FCM devices table
CREATE TABLE fcm_devices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    android_id VARCHAR(255) NOT NULL UNIQUE,
    fcm_token VARCHAR(255) NOT NULL,
    restaurant_id INT,
    topics JSON,
    last_used_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_android_id (android_id),
    INDEX idx_restaurant_id (restaurant_id),
    INDEX idx_fcm_token (fcm_token)
);
```

#### Firebase Admin SDK Setup

```bash
# Node.js
npm install firebase-admin

# Python
pip install firebase-admin

# PHP
composer require kreait/firebase-php
```

### 2. Backend API Endpoints

#### Endpoint 1: User Login with FCM Token

```typescript
// POST /smartwatch/registration/login
app.post('/smartwatch/registration/login', async (req, res) => {
  const { android_id, server_code, fcm_token } = req.body;

  try {
    // 1. Validate server code
    const device = await db.query(
      'SELECT * FROM smartwatches WHERE android_id = ? AND server_code = ?',
      [android_id, server_code]
    );

    if (!device.length) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // 2. Update FCM token in database
    if (fcm_token) {
      await db.query(
        'UPDATE smartwatches SET fcm_token = ?, fcm_registered_at = NOW() WHERE android_id = ?',
        [fcm_token, android_id]
      );
    }

    // 3. Subscribe device to topics
    const restaurantId = device[0].restaurant_id;
    const topics = [
      'hello',
      `device-${android_id}`,
      `restaurant-${restaurantId}`
    ];

    await subscribeToTopics(fcm_token, topics);

    res.json({
      success: true,
      smartwatch: device[0],
      user: { username: 'server_name' }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

#### Endpoint 2: Update FCM Token

```typescript
// POST /smartwatch/update-fcm-token
app.post('/smartwatch/update-fcm-token', async (req, res) => {
  const { android_id, fcm_token } = req.body;

  try {
    // Unsubscribe old token from all topics
    const device = await db.query(
      'SELECT fcm_token, fcm_topics FROM smartwatches WHERE android_id = ?',
      [android_id]
    );

    if (device.length && device[0].fcm_token) {
      const oldTopics = JSON.parse(device[0].fcm_topics || '[]');
      await unsubscribeFromTopics(device[0].fcm_token, oldTopics);
    }

    // Subscribe new token to all topics
    const updatedDevice = await db.query(
      'SELECT restaurant_id FROM smartwatches WHERE android_id = ?',
      [android_id]
    );

    const restaurantId = updatedDevice[0].restaurant_id;
    const topics = [
      'hello',
      `device-${android_id}`,
      `restaurant-${restaurantId}`
    ];

    await subscribeToTopics(fcm_token, topics);

    // Update database
    await db.query(
      'UPDATE smartwatches SET fcm_token = ?, fcm_topics = ? WHERE android_id = ?',
      [fcm_token, JSON.stringify(topics), android_id]
    );

    res.json({ success: true, message: 'FCM token updated' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

#### Endpoint 3: Register FCM Device

```typescript
// POST /smartwatch/fcm/register-device
app.post('/smartwatch/fcm/register-device', async (req, res) => {
  const { android_id, fcm_token, restaurant_id, topics } = req.body;

  try {
    // Insert or update device in database
    await db.query(
      `INSERT INTO fcm_devices (android_id, fcm_token, restaurant_id, topics)
       VALUES (?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
       fcm_token = VALUES(fcm_token),
       topics = VALUES(topics),
       updated_at = NOW()`,
      [android_id, fcm_token, restaurant_id, JSON.stringify(topics)]
    );

    // Subscribe to all topics
    await subscribeToTopics(fcm_token, topics);

    res.json({ success: true, message: 'Device registered successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});
```

### 3. Firebase Admin SDK Helper Functions

```typescript
const admin = require('firebase-admin');
const serviceAccount = require('./path/to/serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

/**
 * Subscribe device to multiple topics
 */
async function subscribeToTopics(fcmToken, topics) {
  try {
    for (const topic of topics) {
      await admin.messaging().subscribeToTopic(fcmToken, topic);
      console.log(`Subscribed ${fcmToken.substring(0, 20)}... to topic: ${topic}`);
    }
  } catch (error) {
    console.error('Error subscribing to topics:', error);
    throw error;
  }
}

/**
 * Unsubscribe device from multiple topics
 */
async function unsubscribeFromTopics(fcmToken, topics) {
  try {
    for (const topic of topics) {
      await admin.messaging().unsubscribeFromTopic(fcmToken, topic);
      console.log(`Unsubscribed ${fcmToken.substring(0, 20)}... from topic: ${topic}`);
    }
  } catch (error) {
    console.error('Error unsubscribing from topics:', error);
    throw error;
  }
}

/**
 * Send notification to topic
 */
async function sendNotificationToTopic(topic, title, body, data = {}) {
  try {
    const message = {
      notification: { title, body },
      data: data,
      topic: topic
    };

    const response = await admin.messaging().send(message);
    console.log('Successfully sent message to topic:', response);
    return { success: true, messageId: response };
  } catch (error) {
    console.error('Error sending message to topic:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send notification to specific device
 */
async function sendNotificationToDevice(fcmToken, title, body, data = {}, priority = 'high') {
  try {
    const message = {
      notification: { title, body },
      data: data,
      token: fcmToken,
      android: {
        priority: priority,
        ttl: 0 // Deliver immediately
      }
    };

    const response = await admin.messaging().send(message);
    console.log('Successfully sent message to device:', response);
    return { success: true, messageId: response };
  } catch (error) {
    console.error('Error sending message to device:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Send service call notification (urgent)
 */
async function sendServiceCallNotification(androidId, restaurantId, tableNumber, callType = 'service') {
  const topic = `device-${androidId}`;
  
  const message = {
    notification: {
      title: 'Service Call',
      body: `Table ${tableNumber} needs ${callType}`
    },
    data: {
      type: 'service_call',
      table_number: tableNumber,
      call_type: callType,
      restaurant_id: restaurantId.toString(),
      priority: 'urgent',
      timestamp: new Date().toISOString()
    },
    topic: topic,
    android: {
      priority: 'high'
    }
  };

  try {
    const response = await admin.messaging().send(message);
    console.log(`Service call sent to ${topic}:`, response);
    return { success: true, messageId: response };
  } catch (error) {
    console.error(`Error sending service call to ${topic}:`, error);
    return { success: false, error: error.message };
  }
}

module.exports = {
  subscribeToTopics,
  unsubscribeFromTopics,
  sendNotificationToTopic,
  sendNotificationToDevice,
  sendServiceCallNotification
};
```

---

## Complete Message Flow

### Flow 1: User Login & Registration

```
1. SMARTWATCH APP
   │
   ├─ App loads → RegistrationCheckScreen
   ├─ Get Android ID (unique per device)
   ├─ Call FCMService.getToken()
   │  └─ Returns: FCM token (unique per device + Firebase project)
   └─ Navigate to LoginScreen

2. LOGIN SCREEN
   │
   ├─ User enters 2-digit server code
   ├─ Call API: /smartwatch/registration/login
   │  ├─ Body: { android_id, server_code, fcm_token }
   │  └─ Header: Authorization: Bearer JWT_TOKEN
   └─ Response: { success: true, smartwatch, user }

3. BACKEND SERVER
   │
   ├─ Validate server code in database
   ├─ Update smartwatches table:
   │  └─ fcm_token = new token
   │  └─ fcm_registered_at = NOW()
   ├─ Call Firebase Admin SDK:
   │  ├─ Subscribe fcm_token to "hello"
   │  ├─ Subscribe fcm_token to "device-{androidId}"
   │  └─ Subscribe fcm_token to "restaurant-{restaurantId}"
   └─ Return success response

4. SMARTWATCH APP (continued)
   │
   ├─ Save android_id & server_code to AsyncStorage
   ├─ Call FCMService methods:
   │  ├─ subscribeToDevice(androidId)
   │  ├─ subscribeToRestaurant(restaurantId)
   │  └─ subscribeToTopic("hello")
   └─ Navigate to DashboardScreen

5. DASHBOARD SCREEN
   │
   ├─ Setup notification listener: FCMService.onNotificationReceived()
   ├─ Listen for incoming messages
   └─ Handle notification display & alerts
```

### Flow 2: Service Call Notification

```
1. RESTAURANT POS SYSTEM
   │
   ├─ Waiter presses "Service Call" for Table T09
   └─ Sends HTTP request to backend API

2. BACKEND SERVER
   │
   ├─ Receive service call request
   ├─ Look up smartwatch for restaurant:
   │  └─ SELECT * FROM smartwatches WHERE restaurant_id = ?
   │
   ├─ Get smartwatch FCM token
   │  └─ Example: "dXf2Z4v3w..."
   │
   ├─ Prepare FCM message:
   │  {
   │    "notification": {
   │      "title": "Service Call",
   │      "body": "Table T09 needs service"
   │    },
   │    "data": {
   │      "type": "service_call",
   │      "table_number": "T09",
   │      "call_type": "service",
   │      "priority": "urgent",
   │      "notification_id": "uuid"
   │    },
   │    "token": "dXf2Z4v3w...",
   │    "android": {
   │      "priority": "high",
   │      "ttl": "0s"
   │    }
   │  }
   │
   └─ Call admin.messaging().send(message)

3. GOOGLE FCM SERVICE
   │
   ├─ Receive message from backend
   ├─ Look up device registration for token "dXf2Z4v3w..."
   ├─ Check device is online:
   │  ├─ If online → Deliver immediately
   │  └─ If offline → Queue for when device comes online
   └─ Send to Google Play Services on smartwatch

4. SMARTWATCH (ANDROID)
   │
   ├─ Google Play Services receives message
   ├─ Trigger MyFirebaseMessagingService.onMessageReceived()
   │  ├─ Create high-priority Android notification
   │  ├─ Vibrate device (urgent pattern: 8 bursts)
   │  ├─ Send event to React Native layer
   │  └─ Show notification on lock screen
   └─ Application is now awake/visible to user

5. REACT NATIVE APP
   │
   ├─ FCMService.onNotificationReceived() callback triggered
   ├─ Pass notification to DashboardScreen
   └─ DashboardScreen.handleNewNotification():
      ├─ Extract: title, body, priority
      ├─ Call NotificationAlerts.vibrateUrgent()
      ├─ Call ScreenWake.wakeForUrgent() (60 seconds)
      ├─ Display flash notification in UI
      └─ Add to notification history list

6. RESULT
   ├─ Waiter SEES:
   │  ├─ Vibrating smartwatch
   │  ├─ Screen turns on
   │  ├─ "Service Call" notification visible
   │  └─ "Table T09 needs service" message
   └─ Time taken: < 2 seconds from POS to smartwatch
```

### Flow 3: Logout & Cleanup

```
1. DASHBOARD SCREEN
   │
   ├─ User taps "Logout" button
   └─ Call API: /smartwatch/registration/logout
      └─ Body: { android_id }

2. BACKEND SERVER
   │
   ├─ Validate android_id
   ├─ Get all topics from smartwatches table
   │  └─ topics: ["hello", "device-{androidId}", "restaurant-{restaurantId}"]
   │
   ├─ Call Firebase Admin SDK:
   │  ├─ Unsubscribe fcm_token from "hello"
   │  ├─ Unsubscribe fcm_token from "device-{androidId}"
   │  └─ Unsubscribe fcm_token from "restaurant-{restaurantId}"
   │
   ├─ Clear FCM data from database:
   │  └─ UPDATE smartwatches SET fcm_token = NULL WHERE android_id = ?
   │
   └─ Return success response

3. SMARTWATCH APP
   │
   ├─ Call FCMService.clearAllTopics()
   │  └─ Unsubscribe from all topics locally
   │
   ├─ Clear AsyncStorage:
   │  └─ Remove: server_code, server_name
   │  └─ Keep: android_id (for next login)
   │
   └─ Navigate back to RegistrationCheckScreen
```

---

## Topic-Based Messaging

### Topic Structure

Topics enable **broadcast messaging** to multiple devices simultaneously:

#### 1. Global Topic
```
Topic: "hello"
├─ All smartwatches subscribed
├─ Use case: App announcements, maintenance notices
└─ Example: "App update available"
```

#### 2. Device-Specific Topic
```
Topic: "device-{androidId}"
├─ Single smartwatch subscribed
├─ Use case: Personalized notifications
└─ Example: "Your FCM token expired, please re-register"
```

#### 3. Restaurant-Wide Topic
```
Topic: "restaurant-{restaurantId}"
├─ All smartwatches in a restaurant subscribed
├─ Use case: Service calls, orders, broadcast messages
└─ Example: "Service call - Table 5"
```

#### 4. Custom Topics (Future)
```
Topic: "zone-{zoneId}"
Topic: "floor-{floorId}"
Topic: "shift-{shiftId}"
└─ Examples of extensible topic structure
```

### Sending to Topics (Backend)

```typescript
// Send to all devices globally
sendNotificationToTopic('hello', 'Announcement', 'System maintenance at 2 AM');

// Send to specific restaurant
sendNotificationToTopic(
  'restaurant-5',
  'Service Call',
  'Table T09 needs assistance',
  {
    table_number: 'T09',
    call_type: 'service',
    priority: 'urgent'
  }
);

// Send to specific device
sendNotificationToDevice(
  'dXf2Z4v3w...',
  'FCM Token Update',
  'Your device token has been updated',
  { type: 'system_message' },
  'high'
);
```

### Subscribe/Unsubscribe Topics (App)

```typescript
// In LoginScreen after successful login
await FCMService.subscribeToDevice(androidId);
await FCMService.subscribeToRestaurant(restaurantId);
await FCMService.subscribeToTopic('hello');

// In DashboardScreen on logout
await FCMService.clearAllTopics(); // Unsubscribes from all
```

---

## Notification Handling & Reliability

### Multi-Layer Alert System

The app implements multiple layers of alerts to ensure notifications are **never missed**:

#### Layer 1: Android System Notification
- High-priority FCM notification
- Shown on lock screen
- Persistent until dismissed
- Custom sound (optional)

#### Layer 2: Vibration Pattern (Haptic Feedback)
```typescript
// notificationAlerts.ts - Different patterns by priority:

vibrateUrgent():   [0, 400, 200, 400, 200, 400, 200, 400] // 8 bursts (aggressive)
vibrateNormal():   [0, 200, 100, 200]                      // 2 pulses
vibrateInfo():     [0, 100]                                 // 1 pulse

// In DashboardScreen.handleNewNotification():
if (type === 'urgent') NotificationAlerts.vibrateUrgent();
else if (type === 'normal') NotificationAlerts.vibrateNormal();
else NotificationAlerts.vibrateInfo();
```

#### Layer 3: Screen Wake
```typescript
// screenWake.ts - Turns screen on with timed duration:

wakeForUrgent():   60 seconds  // Long wake for urgent service calls
wakeForNormal():   30 seconds  // Medium wake for regular notifications
wakeForInfo():     15 seconds  // Short wake for info messages

// Prevents sleep/battery optimization from hiding notification
```

#### Layer 4: Visual Flash Notification
```typescript
// DashboardScreen - Shows 15-second temporary notification banner:
{
  title: "Service Call",
  body: "Table T09 needs service",
  timestamp: 1234567890,
  priority: "urgent"
}
```

### Background & Offline Handling

#### Case 1: App in Foreground
✅ **Immediate delivery**
- onMessageReceived() called instantly
- Notification displayed within 100ms
- User sees visual & haptic feedback

#### Case 2: App in Background
✅ **Notification created + event queued**
- Native notification appears immediately
- React Native event triggered when app comes to foreground
- No data loss

#### Case 3: App Closed
✅ **Notification persists + consumed on reopen**
- Native notification stays in tray
- consumePendingNotification() retrieves it when app reopens
- Full notification context preserved

#### Case 4: Device Offline
✅ **Message queued by Google Play Services**
- FCM queues message for up to 4 weeks
- Delivers when device comes online
- Priority determines queue position

### Reliability Features

```typescript
// 1. Automatic Token Refresh
FCMService.onTokenRefresh(() => {
  // Update server with new token
  API.updateFcmToken(androidId, newToken);
});

// 2. Periodic Health Check (optional)
setInterval(() => {
  API.sendTestNotification(androidId)
    .then(response => {
      if (!response.success) {
        // Re-register device
        API.registerFcmDevice(androidId, fcmToken, restaurantId);
      }
    });
}, 60 * 60 * 1000); // Every hour

// 3. Error Recovery
try {
  await FCMService.subscribeToRestaurant(restaurantId);
} catch (error) {
  console.error('Subscription failed:', error);
  // Retry with exponential backoff
  await retryWithBackoff(() => 
    FCMService.subscribeToRestaurant(restaurantId)
  );
}
```

---

## API Endpoints

### Client-to-Server Endpoints

#### 1. Check Registration
```
POST /smartwatch/registration/check-registration
Body: { android_id: string }
Response: { success: boolean, is_registered: boolean }
```

#### 2. Login
```
POST /smartwatch/registration/login
Body: { 
  android_id: string,
  server_code: string,
  fcm_token?: string
}
Response: { 
  success: boolean,
  smartwatch: { id, android_id, ... },
  user: { username, ... }
}
```

#### 3. Logout
```
POST /smartwatch/registration/logout
Body: { android_id: string }
Response: { success: boolean }
```

#### 4. Update FCM Token
```
POST /smartwatch/update-fcm-token
Body: { 
  android_id: string,
  fcm_token: string
}
Response: { success: boolean }
```

#### 5. Register FCM Device
```
POST /smartwatch/fcm/register-device
Body: { 
  android_id: string,
  fcm_token: string,
  restaurant_id?: number,
  topics: string[]
}
Response: { success: boolean }
```

#### 6. Send Test Notification
```
POST /smartwatch/fcm/test-notification
Body: { android_id: string }
Response: { success: boolean, message_id?: string }
```

#### 7. Get Service Calls
```
GET /smartwatch/service-calls
Response: { success: boolean, calls: ServiceCall[] }
```

#### 8. Acknowledge Service Call
```
POST /smartwatch/service-calls/{callId}/acknowledge
Body: {}
Response: { success: boolean }
```

### Server-to-Client (FCM Messages)

Messages are sent via FCM API and contain:

```json
{
  "notification": {
    "title": "Service Call",
    "body": "Table T09 needs service"
  },
  "data": {
    "type": "service_call",
    "table_number": "T09",
    "call_type": "service",
    "priority": "urgent",
    "restaurant_id": "5",
    "notification_id": "uuid-123",
    "timestamp": "2024-01-15T14:30:00Z"
  },
  "android": {
    "priority": "high",
    "ttl": "0s"
  }
}
```

---

## Configuration & Setup

### 1. Firebase Project Setup

#### Step 1: Create Firebase Project
1. Go to [console.firebase.google.com](https://console.firebase.google.com)
2. Click "Create Project"
3. Enter project name (e.g., "LuxegenieWatch")
4. Select region

#### Step 2: Register Android App
1. Project Settings → Add App → Android
2. Enter package name: `com.example.smartwatch`
3. Download `google-services.json`
4. Copy to: `android/app/google-services.json`

#### Step 3: Generate Service Account Key
1. Project Settings → Service Accounts
2. Click "Generate New Private Key"
3. Download JSON file
4. Store securely on backend (DO NOT commit to git)

### 2. Backend Configuration

#### Environment Variables
```bash
# .env file
FIREBASE_PROJECT_ID=luxegeniewatch-xxxxx
FIREBASE_PRIVATE_KEY=-----BEGIN PRIVATE KEY-----\n...
FIREBASE_CLIENT_EMAIL=firebase-adminsdk-xxxxx@luxegeniewatch-xxxxx.iam.gserviceaccount.com
FCM_TOPIC_PREFIX=luxegeniewatch
DATABASE_URL=mysql://user:pass@localhost/luxegeniewatch
```

#### Initialize Firebase Admin
```typescript
// firebase-admin-config.ts
import * as admin from 'firebase-admin';

admin.initializeApp({
  credential: admin.credential.cert({
    projectId: process.env.FIREBASE_PROJECT_ID,
    privateKey: process.env.FIREBASE_PRIVATE_KEY,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL
  })
});

export default admin;
```

### 3. Android Configuration

#### AndroidManifest.xml Permissions
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.WAKE_LOCK" />
<uses-permission android:name="android.permission.VIBRATE" />
<uses-permission android:name="android.permission.POST_NOTIFICATIONS" />
<uses-permission android:name="android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS" />
```

#### google-services.json Location
```
android/app/google-services.json
```

### 4. App Configuration

#### Environment Variables (.env)
```bash
API_BASE_URL=https://api.mywoobly.com/api/v1
FIREBASE_WEB_API_KEY=xxxxxxxxxxxxx
```

---

## Testing & Troubleshooting

### 1. Manual Testing

#### Test Vibration
```typescript
// Add to DashboardScreen
import NotificationAlerts from '../services/notificationAlerts';

<TouchableOpacity onPress={() => NotificationAlerts.vibrateUrgent()}>
  <Text>Test Vibration</Text>
</TouchableOpacity>
```

#### Test Screen Wake
```typescript
import ScreenWake from '../services/screenWake';

<TouchableOpacity onPress={() => ScreenWake.wakeForUrgent()}>
  <Text>Test Screen Wake</Text>
</TouchableOpacity>
```

#### Test FCM Notification
1. Go to Firebase Console → Cloud Messaging
2. Click "Send your first message"
3. Title: "Test Notification"
4. Target: Select device by FCM token
5. Send

#### Test Service Call
```bash
curl -X POST https://api.mywoobly.com/api/v1/smartwatch/fcm/test-notification \
  -H "Authorization: Bearer JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"android_id": "device-123"}'
```

### 2. Debugging

#### Check FCM Token
```typescript
// In App.tsx
useEffect(() => {
  FCMService.getToken().then(token => {
    console.log('FCM Token:', token);
    // Copy this and save in backend database
  });
}, []);
```

#### Monitor Topic Subscriptions
```typescript
// In fcmService.ts
console.log('Subscribed topics:', Array.from(this.subscribedTopics));
// Should show: ['hello', 'device-androidId', 'restaurant-restaurantId']
```

#### Verify Backend Integration
```bash
# Check if FCM token is stored
mysql> SELECT android_id, fcm_token FROM smartwatches WHERE android_id='device-123';

# Check topic subscriptions
mysql> SELECT android_id, fcm_topics FROM smartwatches WHERE android_id='device-123';
```

#### Monitor Logs
```bash
# Backend logs
tail -f /var/log/mywoobly/app.log | grep "FCM"

# Android logcat
adb logcat | grep "FirebaseMessaging\|FCM"
```

### 3. Common Issues

#### Issue: "Notification not received"
**Solution:**
1. Verify FCM token is in database: `SELECT fcm_token FROM smartwatches WHERE android_id=?`
2. Check topic subscriptions: `SELECT fcm_topics FROM smartwatches WHERE android_id=?`
3. Send test notification via Firebase Console
4. Check Android logcat: `adb logcat | grep FCM`
5. Verify Firebase project ID in google-services.json

#### Issue: "Token expires after logout"
**Solution:**
1. Ensure `unsubscribeFromTopics()` is called on server logout
2. Delete FCM token from database: `UPDATE smartwatches SET fcm_token=NULL WHERE android_id=?`
3. Remove AsyncStorage entries on app logout

#### Issue: "Screen not waking"
**Solution:**
1. Verify WAKE_LOCK permission in AndroidManifest.xml
2. Ensure ScreenWakeModule is registered in MainApplication.kt
3. Test with `ScreenWake.wakeForUrgent()` button
4. Check logcat: `adb logcat | grep "ScreenWake"`

#### Issue: "Battery drain"
**Solution:**
1. Verify WakeLock is being released after timeout
2. Don't call `wakeForUrgent()` too frequently
3. Check for `subscribeToTopic()` loops causing re-subscriptions
4. Use health check sparingly (not more than hourly)

### 4. Firebase Console Testing

#### Send Message via Console
1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select Project → Cloud Messaging
3. Click "New Campaign" → "FCM Notification"
4. Title: "Test Title"
5. Message: "Test Message"
6. Target:
   - Single Device: Paste FCM token
   - Topic: Enter "hello" or "restaurant-5"
7. Click Send
8. Check app for notification

#### Monitor Message Delivery
1. Firebase Console → Cloud Messaging → Reports
2. Shows delivery stats, errors, successes
3. Check error messages if delivery fails

---

## Summary

### Key Takeaways

1. **FCM is the backbone** - All notifications flow through Google's FCM service
2. **Topics enable broadcast** - Send to restaurant, device, or global topics
3. **Server stores tokens** - Backend maintains FCM token registry
4. **Multiple reliability layers** - Vibration, screen wake, visual alerts ensure notifications are seen
5. **Always handle offline** - FCM queues messages for offline devices
6. **Test regularly** - Use Firebase Console and test endpoints to verify integration

### Quick Reference

| Component | Role | Technology |
|-----------|------|-----------|
| Firebase Project | FCM infrastructure | Google Cloud |
| Backend Server | Message orchestration | Node.js + Firebase Admin SDK |
| Smartwatch App | Notification reception | React Native + FCM SDK |
| Database | Token storage | MySQL/PostgreSQL |
| Google Play Services | Message delivery | Android system service |

### Resources

- [Firebase Cloud Messaging Documentation](https://firebase.google.com/docs/cloud-messaging)
- [Firebase Admin SDK for Node.js](https://firebase.google.com/docs/reference/admin/node)
- [Android FCM Integration Guide](https://firebase.google.com/docs/cloud-messaging/android/client)
- [React Native Firebase Package](https://rnfirebase.io/)

---

**Last Updated:** May 7, 2026
**Version:** 1.0
**Status:** Production Ready

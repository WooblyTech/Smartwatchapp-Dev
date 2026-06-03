# Backend FCM Integration Guide

## Overview
This guide shows how to integrate Firebase Cloud Messaging (FCM) with your backend to replace Pusher Beams functionality.

## 1. Required Backend Changes

### A. Database Schema Updates

Add FCM-related fields to your existing tables:

```sql
-- Add FCM token field to smartwatches table
ALTER TABLE smartwatches ADD COLUMN fcm_token VARCHAR(255);
ALTER TABLE smartwatches ADD COLUMN fcm_topics JSON; -- Store subscribed topics
ALTER TABLE smartwatches ADD COLUMN fcm_registered_at TIMESTAMP;

-- Optional: Create dedicated FCM devices table
CREATE TABLE fcm_devices (
    id INT AUTO_INCREMENT PRIMARY KEY,
    android_id VARCHAR(255) NOT NULL UNIQUE,
    fcm_token VARCHAR(255) NOT NULL,
    restaurant_id INT,
    topics JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_android_id (android_id),
    INDEX idx_restaurant_id (restaurant_id)
);
```

### B. Firebase Admin SDK Setup

Install Firebase Admin SDK in your backend:

```bash
# Node.js
npm install firebase-admin

# PHP
composer require kreait/firebase-php

# Python
pip install firebase-admin
```

### C. Firebase Service Account

1. Go to Firebase Console → Project Settings → Service Accounts
2. Generate new private key (downloads JSON file)
3. Store securely on your server (DO NOT commit to git)

## 2. Backend API Endpoints

### Node.js/Express Implementation

```javascript
const admin = require('firebase-admin');
const serviceAccount = require('./path/to/serviceAccountKey.json');

// Initialize Firebase Admin
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Middleware to handle FCM operations
class FCMService {
  static async sendToTopic(topic, title, body, data = {}) {
    const message = {
      notification: { title, body },
      data: data,
      topic: topic
    };

    try {
      const response = await admin.messaging().send(message);
      console.log('FCM message sent successfully:', response);
      return { success: true, messageId: response };
    } catch (error) {
      console.error('FCM send error:', error);
      return { success: false, error: error.message };
    }
  }

  static async sendToDevice(fcmToken, title, body, data = {}) {
    const message = {
      notification: { title, body },
      data: data,
      token: fcmToken
    };

    try {
      const response = await admin.messaging().send(message);
      return { success: true, messageId: response };
    } catch (error) {
      console.error('FCM send to device error:', error);
      return { success: false, error: error.message };
    }
  }
}

// API Routes

// Updated login endpoint to handle FCM token
app.post('/api/v1/smartwatch/registration/login', async (req, res) => {
  try {
    const { android_id, server_code, fcm_token } = req.body;

    // Verify login credentials (your existing login logic)
    const smartwatch = await verifyLoginCredentials(android_id, server_code);
    
    if (!smartwatch) {
      return res.status(404).json({ 
        success: false, 
        message: 'Invalid server code or device not registered' 
      });
    }

    // Update FCM token in database if provided
    if (fcm_token) {
      await db.query(`
        UPDATE smartwatches 
        SET fcm_token = ?, fcm_registered_at = NOW() 
        WHERE android_id = ?
      `, [fcm_token, android_id]);
      
      console.log('Login: FCM token updated for device:', android_id);
    }

    res.json({ 
      success: true, 
      smartwatch: smartwatch,
      message: 'Login successful' 
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Login failed' 
    });
  }
});

app.post('/api/v1/smartwatch/fcm/register-device', async (req, res) => {
  try {
    const { android_id, fcm_token, restaurant_id, topics } = req.body;

    // Update database with FCM token
    await db.query(`
      UPDATE smartwatches 
      SET fcm_token = ?, fcm_topics = ?, fcm_registered_at = NOW() 
      WHERE android_id = ?
    `, [fcm_token, JSON.stringify(topics), android_id]);

    // Or insert into dedicated FCM table
    await db.query(`
      INSERT INTO fcm_devices (android_id, fcm_token, restaurant_id, topics) 
      VALUES (?, ?, ?, ?) 
      ON DUPLICATE KEY UPDATE 
        fcm_token = VALUES(fcm_token), 
        topics = VALUES(topics), 
        updated_at = NOW()
    `, [android_id, fcm_token, restaurant_id, JSON.stringify(topics)]);

    res.json({ 
      success: true, 
      message: 'FCM device registered successfully',
      topics: topics 
    });

  } catch (error) {
    console.error('FCM device registration error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to register FCM device' 
    });
  }
});

app.post('/api/v1/smartwatch/fcm/test-notification', async (req, res) => {
  try {
    const { android_id } = req.body;

    // Send test notification to device-specific topic
    const result = await FCMService.sendToTopic(
      \`device-\${android_id}\`,
      'Test Notification',
      'FCM integration working successfully!',
      { type: 'test', android_id }
    );

    res.json(result);

  } catch (error) {
    console.error('Test notification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send test notification' 
    });
  }
});

// Send service call notification
app.post('/api/v1/smartwatch/service-calls/notify', async (req, res) => {
  try {
    const { restaurant_id, table_number, message, android_id } = req.body;

    const promises = [];

    // Send to specific device if android_id provided
    if (android_id) {
      promises.push(
        FCMService.sendToTopic(
          \`device-\${android_id}\`,
          'Service Request',
          \`Table \${table_number}: \${message}\`,
          { 
            type: 'service_call', 
            table_number, 
            restaurant_id,
            android_id 
          }
        )
      );
    }

    // Send to restaurant-wide topic
    if (restaurant_id) {
      promises.push(
        FCMService.sendToTopic(
          \`restaurant-\${restaurant_id}\`,
          'Service Request',
          \`Table \${table_number}: \${message}\`,
          { 
            type: 'service_call', 
            table_number, 
            restaurant_id 
          }
        )
      );
    }

    const results = await Promise.all(promises);
    
    res.json({ 
      success: true, 
      results: results,
      message: 'Notifications sent successfully' 
    });

  } catch (error) {
    console.error('Service call notification error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Failed to send service call notification' 
    });
  }
});
```

### PHP Implementation

```php
<?php
require_once 'vendor/autoload.php';

use Kreait\Firebase\Factory;
use Kreait\Firebase\Messaging\CloudMessage;
use Kreait\Firebase\Messaging\Notification;

class FCMService {
    private $messaging;

    public function __construct() {
        $factory = (new Factory)->withServiceAccount('path/to/serviceAccountKey.json');
        $this->messaging = $factory->createMessaging();
    }

    public function sendToTopic($topic, $title, $body, $data = []) {
        try {
            $message = CloudMessage::withTarget('topic', $topic)
                ->withNotification(Notification::create($title, $body))
                ->withData($data);

            $result = $this->messaging->send($message);
            return ['success' => true, 'messageId' => $result];
        } catch (Exception $e) {
            error_log('FCM send error: ' . $e->getMessage());
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }
}

// API Endpoints
$fcmService = new FCMService();

// Register FCM device
if ($_POST['action'] === 'register_device') {
    $android_id = $_POST['android_id'];
    $fcm_token = $_POST['fcm_token'];
    $restaurant_id = $_POST['restaurant_id'] ?? null;
    $topics = json_encode($_POST['topics'] ?? []);

    // Update database
    $stmt = $pdo->prepare("
        UPDATE smartwatches 
        SET fcm_token = ?, fcm_topics = ?, fcm_registered_at = NOW() 
        WHERE android_id = ?
    ");
    $stmt->execute([$fcm_token, $topics, $android_id]);

    echo json_encode(['success' => true, 'message' => 'FCM device registered']);
}

// Send service call notification
if ($_POST['action'] === 'service_call_notify') {
    $restaurant_id = $_POST['restaurant_id'];
    $table_number = $_POST['table_number'];
    $message = $_POST['message'];
    $android_id = $_POST['android_id'] ?? null;

    $results = [];

    // Send to device-specific topic
    if ($android_id) {
        $results[] = $fcmService->sendToTopic(
            "device-{$android_id}",
            'Service Request',
            "Table {$table_number}: {$message}",
            [
                'type' => 'service_call',
                'table_number' => $table_number,
                'restaurant_id' => $restaurant_id
            ]
        );
    }

    // Send to restaurant topic
    if ($restaurant_id) {
        $results[] = $fcmService->sendToTopic(
            "restaurant-{$restaurant_id}",
            'Service Request',
            "Table {$table_number}: {$message}",
            [
                'type' => 'service_call',
                'table_number' => $table_number,
                'restaurant_id' => $restaurant_id
            ]
        );
    }

    echo json_encode(['success' => true, 'results' => $results]);
}
?>
```

## 3. Testing Your Integration

### Test FCM Registration:
```bash
curl -X POST http://your-api.com/api/v1/smartwatch/fcm/register-device \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "android_id": "android_1234567890",
    "fcm_token": "fcm_token_here...",
    "restaurant_id": 3,
    "topics": ["hello", "device-android_1234567890", "restaurant-3"]
  }'
```

### Test Notification:
```bash
curl -X POST http://your-api.com/api/v1/smartwatch/fcm/test-notification \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "android_id": "android_1234567890"
  }'
```

### Send Service Call:
```bash
curl -X POST http://your-api.com/api/v1/smartwatch/service-calls/notify \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "restaurant_id": 3,
    "table_number": "T09",
    "message": "Service requested",
    "android_id": "android_1234567890"
  }'
```

## 4. Migration from Pusher Beams

### Replace Existing Notification Code:

**Old (Pusher Beams):**
```javascript
const response = await fetch('https://INSTANCE.pushnotifications.pusher.com/...', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer PUSHER_SECRET_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    interests: ['hello'],
    fcm: {
      notification: {
        title: 'Hello',
        body: 'Hello world!'
      }
    }
  })
});
```

**New (FCM Direct):**
```javascript
// Use Firebase Admin SDK (recommended)
await FCMService.sendToTopic('hello', 'Hello', 'Hello world!');

// Or direct HTTP API
const response = await fetch('https://fcm.googleapis.com/fcm/send', {
  method: 'POST',
  headers: {
    'Authorization': 'key=YOUR_FCM_SERVER_KEY',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    to: '/topics/hello',
    notification: {
      title: 'Hello',
      body: 'Hello world!'
    }
  })
});
```

## 5. Environment Variables

Add to your backend `.env`:

```env
FIREBASE_SERVICE_ACCOUNT_PATH=/path/to/serviceAccountKey.json
FCM_SERVER_KEY=your_fcm_server_key_here
```

## 6. Security Considerations

1. **Never expose service account JSON in client code**
2. **Validate all incoming FCM tokens**
3. **Rate limit notification endpoints**
4. **Log all notification activities**
5. **Use topics instead of individual tokens when possible**

This integration gives you complete control over push notifications without relying on Pusher Beams' discontinued service.
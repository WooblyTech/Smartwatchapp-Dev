# FCM Migration Guide - Server Side Changes

## Replace Pusher Beams API with Firebase Cloud Messaging API

### Before (Pusher Beams):
```bash
curl -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_PUSHER_SECRET_KEY" \
     -X POST "https://INSTANCE_ID.pushnotifications.pusher.com/publish_api/v1/instances/INSTANCE_ID/publishes" \
     -d '{
       "interests": ["hello"],
       "fcm": {
         "notification": {
           "title": "Hello",
           "body": "Hello, world!"
         }
       }
     }'
```

### After (Firebase Cloud Messaging):
```bash
curl -X POST https://fcm.googleapis.com/fcm/send \
     -H "Authorization: key=YOUR_FCM_SERVER_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "to": "/topics/hello",
       "notification": {
         "title": "Hello",
         "body": "Hello, world!"
       }
     }'
```

## Key Changes:

### 1. **Endpoint Change:**
- Pusher: `https://INSTANCE_ID.pushnotifications.pusher.com/publish_api/v1/instances/INSTANCE_ID/publishes`
- FCM: `https://fcm.googleapis.com/fcm/send`

### 2. **Authentication:**
- Pusher: `Authorization: Bearer PUSHER_SECRET_KEY`
- FCM: `Authorization: key=FCM_SERVER_KEY`

### 3. **Request Body:**
- Pusher: `{"interests": ["topic"], "fcm": {...}}`
- FCM: `{"to": "/topics/topic", "notification": {...}}`

### 4. **Topic Format:**
- Pusher: `"interests": ["hello"]`
- FCM: `"to": "/topics/hello"`

## Example Implementation:

### Node.js/Express:
```javascript
const admin = require('firebase-admin');

// Initialize Firebase Admin SDK
const serviceAccount = require('./path/to/serviceAccountKey.json');
admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Send notification to topic
async function sendNotificationToTopic(topic, title, body, data = {}) {
  const message = {
    notification: {
      title: title,
      body: body
    },
    data: data,
    topic: topic // No "/topics/" prefix needed with Admin SDK
  };

  try {
    const response = await admin.messaging().send(message);
    console.log('Successfully sent message:', response);
    return response;
  } catch (error) {
    console.log('Error sending message:', error);
    throw error;
  }
}

// Usage examples:
await sendNotificationToTopic('hello', 'Test', 'Hello world!');
await sendNotificationToTopic('device-android_123', 'Service Call', 'Table T09 needs service');
await sendNotificationToTopic('restaurant-3', 'New Order', 'Order #123 received');
```

### PHP:
```php
<?php
require_once 'vendor/autoload.php';

use Kreait\Firebase\Factory;
use Kreait\Firebase\Messaging\CloudMessage;
use Kreait\Firebase\Messaging\Notification;

$factory = (new Factory)->withServiceAccount('path/to/serviceAccountKey.json');
$messaging = $factory->createMessaging();

function sendNotificationToTopic($topic, $title, $body, $data = []) {
    global $messaging;
    
    $message = CloudMessage::withTarget('topic', $topic)
        ->withNotification(Notification::create($title, $body))
        ->withData($data);

    try {
        $result = $messaging->send($message);
        echo 'Message sent successfully: ' . $result;
        return $result;
    } catch (Exception $e) {
        echo 'Error sending message: ' . $e->getMessage();
        throw $e;
    }
}

// Usage:
sendNotificationToTopic('hello', 'Test', 'Hello world!');
?>
```

## Getting FCM Server Key:

1. Go to Firebase Console: https://console.firebase.google.com/
2. Select your project
3. Go to Project Settings > Cloud Messaging
4. Copy the "Server key" from the "Cloud Messaging API (Legacy)" section

## Required Changes in Your Backend:

1. **Replace Pusher credentials** with FCM server key
2. **Update API endpoint** from Pusher to FCM
3. **Change request format** from interests to topics
4. **Update error handling** for FCM responses
5. **Test with new topic names** (hello, device-{androidId}, restaurant-{id})

This migration eliminates the Pusher Beams dependency completely and uses Firebase Cloud Messaging directly.
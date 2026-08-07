package com.luxegeniewatch

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import androidx.core.app.NotificationCompat
import com.facebook.react.ReactApplication
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class MyFirebaseMessagingService : FirebaseMessagingService() {

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        Log.d("FCM", "Message received from: ${remoteMessage.from}")
        
        var title: String? = null
        var body: String? = null
        var priority: String = "normal"
        
        // Check if message contains a data payload
        if (remoteMessage.data.isNotEmpty()) {
            Log.d("FCM", "Message data payload: ${remoteMessage.data}")
            
            // Extract title and body from data if not in notification payload
            title = remoteMessage.data["title"] ?: remoteMessage.data["notification_title"]
            body = remoteMessage.data["body"] ?: remoteMessage.data["message"]
            priority = remoteMessage.data["priority"] ?: remoteMessage.data["call_type"] ?: "normal"
        }
        
        // Check if message contains a notification payload (overrides data)
        remoteMessage.notification?.let {
            Log.d("FCM", "Message Notification Title: ${it.title}")
            Log.d("FCM", "Message Notification Body: ${it.body}")
            title = it.title
            body = it.body
        }

        val payloadForApp = mutableMapOf<String, String>()
        payloadForApp.putAll(remoteMessage.data)
        payloadForApp["title"] = title ?: "Notification"
        payloadForApp["body"] = body ?: "You have a new message"
        payloadForApp["from"] = remoteMessage.from ?: "unknown"
        payloadForApp["notification_tap_source"] = "fcm_service"
        if (!payloadForApp.containsKey("notification_id")) {
            payloadForApp["notification_id"] = "msg-${System.currentTimeMillis()}"
        }
        
        // Send event to React Native
        sendNotificationToReactNative(title, body, payloadForApp, remoteMessage.from)

        // Always save the payload so the app can show it once it's in the foreground
        FirebaseMessagingModule.savePendingNotification(applicationContext, payloadForApp)

        // WhatsApp-call-style takeover: bring the app to the foreground over
        // everything. Requires the "Display over other apps" permission to work
        // from the background on Android 10+.
        launchAlertActivity(payloadForApp)

        // Show high-priority notification with vibration (fallback + tray entry)
        if (title != null || body != null) {
            showNotification(
                title ?: "Notification",
                body ?: "You have a new message",
                priority,
                payloadForApp
            )
        }
    }

    private fun launchAlertActivity(payload: Map<String, String>) {
        try {
            val canOverlay = Build.VERSION.SDK_INT < Build.VERSION_CODES.Q ||
                Settings.canDrawOverlays(applicationContext)
            if (!canOverlay) {
                Log.w("FCM", "No overlay permission — relying on full-screen intent instead")
                return
            }
            val intent = Intent(this, MainActivity::class.java).apply {
                addFlags(
                    Intent.FLAG_ACTIVITY_NEW_TASK or
                    Intent.FLAG_ACTIVITY_SINGLE_TOP or
                    Intent.FLAG_ACTIVITY_CLEAR_TOP or
                    Intent.FLAG_ACTIVITY_REORDER_TO_FRONT
                )
                for ((key, value) in payload) putExtra(key, value)
                putExtra("notification_tap_source", "fcm_fullscreen_alert")
            }
            startActivity(intent)
            Log.d("FCM", "Launched full-screen alert activity")
        } catch (e: Exception) {
            Log.e("FCM", "Failed to launch alert activity: ${e.message}")
        }
    }

    private fun sendNotificationToReactNative(title: String?, body: String?, data: Map<String, String>, from: String?) {
        try {
            val application = application as? ReactApplication
            val reactContext = application?.reactHost?.currentReactContext
            
            if (reactContext != null) {
                val params = Arguments.createMap()
                params.putString("title", title)
                params.putString("body", body)
                params.putString("from", from)
                
                // Add data payload
                val dataMap = Arguments.createMap()
                for ((key, value) in data) {
                    dataMap.putString(key, value)
                }
                params.putMap("data", dataMap)
                
                reactContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("onNotificationReceived", params)
                
                Log.d("FCM", "Notification sent to React Native: $title from: $from")
            } else {
                Log.w("FCM", "React context not available, cannot send to React Native")
                FirebaseMessagingModule.savePendingNotification(applicationContext, data)
            }
        } catch (e: Exception) {
            Log.e("FCM", "Error sending notification to React Native: ${e.message}")
        }
    }

    private fun showNotification(title: String, body: String, priority: String, payload: Map<String, String>) {
        val notificationManager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        
        // Determine channel and vibration pattern based on priority
        val (channelId, channelName, importance, vibrationPattern) = when (priority.lowercase()) {
            "urgent", "high" -> Tuple4(CHANNEL_ID_URGENT, "Urgent Notifications", 
                NotificationManager.IMPORTANCE_HIGH, longArrayOf(0, 400, 200, 400, 200, 400))
            "info", "low" -> Tuple4(CHANNEL_ID_INFO, "Info Notifications", 
                NotificationManager.IMPORTANCE_DEFAULT, longArrayOf(0, 100))
            else -> Tuple4(CHANNEL_ID_NORMAL, "Normal Notifications", 
                NotificationManager.IMPORTANCE_HIGH, longArrayOf(0, 200, 100, 200))
        }
        
        // Create notification channel for Android O and above
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(channelId, channelName, importance).apply {
                enableVibration(true)
                setVibrationPattern(vibrationPattern)
                setShowBadge(true)
                lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
            }
            notificationManager.createNotificationChannel(channel)
        }
        
        // Create intent to open app when notification is tapped
        val intent = Intent(this, MainActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            for ((key, value) in payload) {
                putExtra(key, value)
            }
        }
        val pendingIntent = PendingIntent.getActivity(
            this, 0, intent,
            PendingIntent.FLAG_ONE_SHOT or PendingIntent.FLAG_IMMUTABLE
        )
        
        // Build notification with appropriate priority
        val notificationBuilder = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.mipmap.ic_launcher)
            .setContentTitle(title)
            .setContentText(body)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setCategory(NotificationCompat.CATEGORY_ALARM)
            .setVibrate(vibrationPattern)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setFullScreenIntent(pendingIntent, true) // Show as heads-up notification
        
        // Wake the screen so notification is visible even when display is off
        val powerManager = getSystemService(Context.POWER_SERVICE) as PowerManager
        val wakeLock = powerManager.newWakeLock(
            @Suppress("DEPRECATION")
            PowerManager.SCREEN_BRIGHT_WAKE_LOCK or PowerManager.ACQUIRE_CAUSES_WAKEUP or PowerManager.ON_AFTER_RELEASE,
            "LuxegenieWatch::FCMScreenWake"
        )
        wakeLock.acquire(10_000L)

        // Show notification
        notificationManager.notify(System.currentTimeMillis().toInt(), notificationBuilder.build())
        Log.d("FCM", "Notification displayed: $title - $body (Priority: $priority)")

        wakeLock.release()
    }
    
    // Helper data class for tuple
    private data class Tuple4<A, B, C, D>(val first: A, val second: B, val third: C, val fourth: D)

    companion object {
        private const val CHANNEL_ID_URGENT = "push_notifications_urgent"
        private const val CHANNEL_ID_NORMAL = "push_notifications_normal"
        private const val CHANNEL_ID_INFO = "push_notifications_info"
    }

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        Log.d("FCM", "New FCM token generated: $token")
        Log.d("FCM", "Token length: ${token.length}")
        // You can send this token to your server if needed
    }
}
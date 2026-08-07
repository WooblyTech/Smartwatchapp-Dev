package com.luxegeniewatch

import android.content.Context
import android.content.Intent
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.google.firebase.messaging.FirebaseMessaging
import com.google.android.gms.tasks.OnCompleteListener
import android.util.Log
import org.json.JSONArray
import org.json.JSONObject

class FirebaseMessagingModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    companion object {
        private const val TAG = "FirebaseMessagingModule"
        private const val PREFS_NAME = "fcm_notifications"
        private const val KEY_PENDING_QUEUE = "pending_notifications_queue"
        private const val MAX_QUEUE = 50

        fun savePendingNotification(context: Context, payload: Map<String, String>) {
            try {
                val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                val existing = prefs.getString(KEY_PENDING_QUEUE, null)
                val array = if (existing.isNullOrEmpty()) JSONArray() else JSONArray(existing)
                array.put(JSONObject(payload))

                // Keep only the most recent MAX_QUEUE entries.
                val capped = if (array.length() > MAX_QUEUE) {
                    val trimmed = JSONArray()
                    for (i in array.length() - MAX_QUEUE until array.length()) trimmed.put(array.get(i))
                    trimmed
                } else {
                    array
                }

                prefs.edit().putString(KEY_PENDING_QUEUE, capped.toString()).apply()
                Log.d(TAG, "Saved pending notification (queue size ${capped.length()})")
            } catch (e: Exception) {
                Log.e(TAG, "Failed to save pending notification payload", e)
            }
        }

        fun handleNotificationTapIntent(intent: Intent?, context: Context) {
            if (intent == null) return

            try {
                val extras = intent.extras ?: return
                if (extras.isEmpty) return

                val payload = mutableMapOf<String, String>()
                for (key in extras.keySet()) {
                    val value = extras.get(key)
                    if (value != null) {
                        payload[key] = value.toString()
                    }
                }

                // Ignore launcher intent without notification payload markers.
                val hasNotificationMarkers = payload.containsKey("notification_id") ||
                    payload.containsKey("google.message_id") ||
                    payload.containsKey("notification_tap_source")

                if (hasNotificationMarkers) {
                    savePendingNotification(context, payload)
                    Log.d(TAG, "Captured notification tap intent extras")
                }
            } catch (e: Exception) {
                Log.e(TAG, "Error while handling notification tap intent", e)
            }
        }

        private fun mapFromJson(jsonString: String): Map<String, String> {
            val payload = mutableMapOf<String, String>()
            val json = JSONObject(jsonString)
            val keys = json.keys()
            while (keys.hasNext()) {
                val key = keys.next()
                payload[key] = json.optString(key, "")
            }
            return payload
        }

        private fun toWritableMap(payload: Map<String, String>): WritableMap {
            val map = Arguments.createMap()
            for ((key, value) in payload) {
                map.putString(key, value)
            }
            return map
        }
    }

    override fun getName(): String {
        return "FirebaseMessaging"
    }

    /**
     * Get the FCM token for this device
     */
    @ReactMethod
    fun getToken(promise: Promise) {
        FirebaseMessaging.getInstance().token.addOnCompleteListener(OnCompleteListener { task ->
            if (!task.isSuccessful) {
                Log.w(TAG, "Fetching FCM registration token failed", task.exception)
                promise.reject("FCM_TOKEN_ERROR", "Failed to get FCM token", task.exception)
                return@OnCompleteListener
            }

            // Get new FCM registration token
            val token = task.result
            Log.d(TAG, "FCM registration token: $token")
            
            promise.resolve(token)
        })
    }

    /**
     * Subscribe to a topic
     */
    @ReactMethod
    fun subscribeToTopic(topic: String, promise: Promise) {
        Log.d(TAG, "Subscribing to topic: $topic")
        
        FirebaseMessaging.getInstance().subscribeToTopic(topic)
            .addOnCompleteListener { task ->
                if (task.isSuccessful) {
                    Log.d(TAG, "Successfully subscribed to topic: $topic")
                    promise.resolve("Successfully subscribed to topic: $topic")
                } else {
                    Log.e(TAG, "Failed to subscribe to topic: $topic", task.exception)
                    promise.reject("TOPIC_SUBSCRIPTION_ERROR", "Failed to subscribe to topic: $topic", task.exception)
                }
            }
    }

    /**
     * Unsubscribe from a topic
     */
    @ReactMethod
    fun unsubscribeFromTopic(topic: String, promise: Promise) {
        Log.d(TAG, "Unsubscribing from topic: $topic")
        
        FirebaseMessaging.getInstance().unsubscribeFromTopic(topic)
            .addOnCompleteListener { task ->
                if (task.isSuccessful) {
                    Log.d(TAG, "Successfully unsubscribed from topic: $topic")
                    promise.resolve("Successfully unsubscribed from topic: $topic")
                } else {
                    Log.e(TAG, "Failed to unsubscribe from topic: $topic", task.exception)
                    promise.reject("TOPIC_UNSUBSCRIPTION_ERROR", "Failed to unsubscribe from topic: $topic", task.exception)
                }
            }
    }

    /**
     * Read and clear any pending notification payload captured before JS was ready.
     */
    /** Backward-compatible: returns the oldest queued notification and removes it. */
    @ReactMethod
    fun consumePendingNotification(promise: Promise) {
        try {
            val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val jsonString = prefs.getString(KEY_PENDING_QUEUE, null)

            if (jsonString.isNullOrEmpty()) {
                promise.resolve(null)
                return
            }

            val array = JSONArray(jsonString)
            if (array.length() == 0) {
                promise.resolve(null)
                return
            }

            val first = array.getJSONObject(0)
            val rest = JSONArray()
            for (i in 1 until array.length()) rest.put(array.get(i))
            prefs.edit().putString(KEY_PENDING_QUEUE, rest.toString()).apply()

            promise.resolve(toWritableMap(mapFromJson(first.toString())))
        } catch (e: Exception) {
            Log.e(TAG, "Failed to consume pending notification", e)
            promise.reject("PENDING_NOTIFICATION_ERROR", "Failed to consume pending notification", e)
        }
    }

    /** Drains ALL queued notifications (arrived while the app was closed/backgrounded). */
    @ReactMethod
    fun consumePendingNotifications(promise: Promise) {
        try {
            val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            val jsonString = prefs.getString(KEY_PENDING_QUEUE, null)

            val result = Arguments.createArray()
            if (jsonString.isNullOrEmpty()) {
                promise.resolve(result)
                return
            }

            val array = JSONArray(jsonString)
            for (i in 0 until array.length()) {
                result.pushMap(toWritableMap(mapFromJson(array.getJSONObject(i).toString())))
            }
            prefs.edit().remove(KEY_PENDING_QUEUE).apply()
            promise.resolve(result)
        } catch (e: Exception) {
            Log.e(TAG, "Failed to consume pending notifications", e)
            promise.reject("PENDING_NOTIFICATIONS_ERROR", "Failed to consume pending notifications", e)
        }
    }

    /**
     * Request notification permission on Android 13+
     */
    @ReactMethod
    fun requestNotificationPermission(promise: Promise) {
        try {
            // On Android 12 and below, notifications are automatically enabled
            // On Android 13+, the system will show the permission dialog automatically
            // This method is here for completeness and future expansion
            Log.d(TAG, "Notification permission handling delegated to system")
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error requesting notification permission", e)
            promise.reject("PERMISSION_ERROR", "Failed to request notification permission", e)
        }
    }

    /**
     * Send event to JavaScript
     */
    private fun sendEvent(eventName: String, params: WritableMap?) {
        try {
            reactApplicationContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                .emit(eventName, params)
        } catch (e: Exception) {
            Log.w(TAG, "Error sending event $eventName: ${e.message}")
        }
    }

    /**
     * Handle notification received (called from MyFirebaseMessagingService)
     */
    fun onNotificationReceived(data: Map<String, String>) {
        val params = Arguments.createMap()
        for ((key, value) in data) {
            params.putString(key, value)
        }
        sendEvent("onNotificationReceived", params)
    }

    /**
     * Handle notification tapped (called from MainActivity)
     */
    fun onNotificationTapped(data: Map<String, String>) {
        val params = Arguments.createMap()
        for ((key, value) in data) {
            params.putString(key, value)
        }
        sendEvent("onNotificationTapped", params)
    }

    /**
     * Emit a notification event to React Native
     * Called from JavaScript when pending notifications need to be re-emitted
     */
    @ReactMethod
    fun emitNotificationEvent(eventName: String, payload: ReadableMap, promise: Promise) {
        try {
            val params = Arguments.createMap()
            // Deep copy the payload to ensure it's properly transmitted
            if (payload.hasKey("data")) {
                val dataMap = payload.getMap("data")
                if (dataMap != null) {
                    params.putMap("data", Arguments.createMap().apply {
                        val iterator = dataMap.keySetIterator()
                        while (iterator.hasNextKey()) {
                            val key = iterator.nextKey()
                            params.putString(key, dataMap.getString(key))
                        }
                    })
                }
            }
            for ((key, value) in mapOf("title" to "title", "body" to "body", "from" to "from")) {
                if (payload.hasKey(key)) {
                    params.putString(key, payload.getString(key))
                }
            }
            sendEvent(eventName, params)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e(TAG, "Error emitting notification event: ${e.message}", e)
            promise.reject("EMIT_ERROR", "Failed to emit notification event", e)
        }
    }
}
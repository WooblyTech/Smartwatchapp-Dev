package com.luxegeniewatch

import android.provider.Settings
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise

/**
 * Native module to get actual Android device ID
 * Uses Settings.Secure.ANDROID_ID which persists across app reinstalls
 */
class DeviceInfoModule(reactContext: ReactApplicationContext) : ReactContextBaseJavaModule(reactContext) {

    override fun getName(): String {
        return "DeviceInfoModule"
    }

    /**
     * Get the unique Android ID for this device
     * This ID is consistent and persists across app reinstalls
     * It only changes on factory reset (Android 8+)
     */
    @ReactMethod
    fun getAndroidId(promise: Promise) {
        try {
            val androidId = Settings.Secure.getString(
                reactApplicationContext.contentResolver,
                Settings.Secure.ANDROID_ID
            )
            
            if (androidId != null && androidId.isNotEmpty()) {
                promise.resolve(androidId)
            } else {
                promise.reject("NO_ANDROID_ID", "Unable to retrieve Android ID")
            }
        } catch (e: Exception) {
            promise.reject("ERROR", "Error getting Android ID: ${e.message}", e)
        }
    }

    /**
     * Get device model name
     */
    @ReactMethod
    fun getDeviceModel(promise: Promise) {
        try {
            val model = android.os.Build.MODEL
            promise.resolve(model)
        } catch (e: Exception) {
            promise.reject("ERROR", "Error getting device model: ${e.message}", e)
        }
    }

    /**
     * Get device manufacturer
     */
    @ReactMethod
    fun getDeviceManufacturer(promise: Promise) {
        try {
            val manufacturer = android.os.Build.MANUFACTURER
            promise.resolve(manufacturer)
        } catch (e: Exception) {
            promise.reject("ERROR", "Error getting manufacturer: ${e.message}", e)
        }
    }
}

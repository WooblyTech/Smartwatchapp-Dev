package com.luxegeniewatch

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import android.util.Log
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class BatteryOptimizationModule(reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    override fun getName() = "BatteryOptimizationModule"

    @ReactMethod
    fun requestIgnoreBatteryOptimizations(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) {
                promise.resolve(true)
                return
            }
            val pm = reactApplicationContext.getSystemService(PowerManager::class.java)
            val pkg = reactApplicationContext.packageName
            if (pm != null && pm.isIgnoringBatteryOptimizations(pkg)) {
                Log.d("BatteryOpt", "Already ignoring battery optimizations")
                promise.resolve(true)
                return
            }
            val intent = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS).apply {
                data = Uri.parse("package:$pkg")
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            reactApplicationContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            Log.e("BatteryOpt", "Failed to request battery optimization exemption", e)
            promise.reject("BATTERY_OPT_ERROR", e.message, e)
        }
    }

    /** Returns true if the app can already draw over other apps. */
    @ReactMethod
    fun canDrawOverlays(promise: Promise) {
        try {
            val allowed = Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
                Settings.canDrawOverlays(reactApplicationContext)
            promise.resolve(allowed)
        } catch (e: Exception) {
            Log.e("BatteryOpt", "canDrawOverlays check failed", e)
            promise.resolve(false)
        }
    }

    /**
     * Opens the "Display over other apps" settings screen so the user can grant
     * the overlay permission. Resolves false if the watch has no such screen.
     */
    @ReactMethod
    fun requestOverlayPermission(promise: Promise) {
        try {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
                Settings.canDrawOverlays(reactApplicationContext)) {
                promise.resolve(true)
                return
            }
            val pkg = reactApplicationContext.packageName
            val intent = Intent(
                Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
                Uri.parse("package:$pkg")
            ).apply { addFlags(Intent.FLAG_ACTIVITY_NEW_TASK) }
            reactApplicationContext.startActivity(intent)
            promise.resolve(true)
        } catch (e: Exception) {
            // Some locked-down watch ROMs don't expose this settings screen.
            Log.e("BatteryOpt", "Overlay permission screen unavailable", e)
            promise.resolve(false)
        }
    }
}

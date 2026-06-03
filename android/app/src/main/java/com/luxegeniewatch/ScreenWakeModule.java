package com.luxegeniewatch;

import android.app.Activity;
import android.view.WindowManager;
import android.os.PowerManager;
import android.content.Context;

import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.Promise;

/**
 * Native module to handle screen wake and keep screen on functionality
 * Ensures notifications can wake the screen even when device is in sleep mode
 */
public class ScreenWakeModule extends ReactContextBaseJavaModule {
    private PowerManager.WakeLock wakeLock;
    private static final String MODULE_NAME = "ScreenWakeModule";

    public ScreenWakeModule(ReactApplicationContext reactContext) {
        super(reactContext);
    }

    @Override
    public String getName() {
        return MODULE_NAME;
    }

    /**
     * Wake up the screen and turn it on
     * Used when urgent notification arrives
     */
    @ReactMethod
    public void wakeUpScreen(int durationSeconds, Promise promise) {
        try {
            Activity activity = getCurrentActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    try {
                        // Turn screen on and show over lock screen
                        activity.getWindow().addFlags(
                            WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON |
                            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED |
                            WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                        );

                        // Acquire wake lock to keep screen on
                        PowerManager powerManager = (PowerManager) getReactApplicationContext()
                            .getSystemService(Context.POWER_SERVICE);
                        
                        if (powerManager != null) {
                            // Release existing wake lock if any
                            releaseWakeLock();
                            
                            // Create new wake lock with timeout
                            wakeLock = powerManager.newWakeLock(
                                PowerManager.SCREEN_BRIGHT_WAKE_LOCK | 
                                PowerManager.ACQUIRE_CAUSES_WAKEUP,
                                "LuxegenieWatch::NotificationWakeLock"
                            );
                            
                            wakeLock.acquire(durationSeconds * 1000L);
                            
                            // Schedule wake lock release after duration
                            new android.os.Handler().postDelayed(() -> {
                                releaseWakeLock();
                                // Remove screen on flags after duration
                                activity.runOnUiThread(() -> {
                                    activity.getWindow().clearFlags(
                                        WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON
                                    );
                                });
                            }, durationSeconds * 1000L);
                        }
                        
                        promise.resolve(true);
                    } catch (Exception e) {
                        promise.reject("SCREEN_WAKE_ERROR", "Failed to wake screen", e);
                    }
                });
            } else {
                promise.reject("NO_ACTIVITY", "No current activity found");
            }
        } catch (Exception e) {
            promise.reject("SCREEN_WAKE_ERROR", "Failed to wake screen", e);
        }
    }

    /**
     * Keep screen on indefinitely (until explicitly turned off)
     */
    @ReactMethod
    public void keepScreenOn(Promise promise) {
        try {
            Activity activity = getCurrentActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    activity.getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    promise.resolve(true);
                });
            } else {
                promise.reject("NO_ACTIVITY", "No current activity found");
            }
        } catch (Exception e) {
            promise.reject("KEEP_SCREEN_ERROR", "Failed to keep screen on", e);
        }
    }

    /**
     * Allow screen to turn off normally
     */
    @ReactMethod
    public void allowScreenOff(Promise promise) {
        try {
            Activity activity = getCurrentActivity();
            if (activity != null) {
                activity.runOnUiThread(() -> {
                    activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    releaseWakeLock();
                    promise.resolve(true);
                });
            } else {
                promise.reject("NO_ACTIVITY", "No current activity found");
            }
        } catch (Exception e) {
            promise.reject("ALLOW_SCREEN_OFF_ERROR", "Failed to allow screen off", e);
        }
    }

    /**
     * Release wake lock if held
     */
    private void releaseWakeLock() {
        if (wakeLock != null && wakeLock.isHeld()) {
            wakeLock.release();
            wakeLock = null;
        }
    }

    /**
     * Cleanup when module is destroyed
     */
    @Override
    public void onCatalystInstanceDestroy() {
        releaseWakeLock();
        super.onCatalystInstanceDestroy();
    }
}

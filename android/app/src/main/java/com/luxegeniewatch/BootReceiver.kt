package com.luxegeniewatch

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            Log.d("BootReceiver", "Boot/update event received — FCM service will resume automatically")
            // Firebase re-delivers its service binding on boot; no manual restart needed.
            // This receiver exists so the system grants RECEIVE_BOOT_COMPLETED and allows
            // our app's services to be awakened by FCM on first push after reboot.
        }
    }
}

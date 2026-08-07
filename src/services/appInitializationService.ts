import FCMService from './fcmService';
import { NativeModules } from 'react-native';

const { FirebaseMessaging } = NativeModules;

class AppInitializationService {
  private isInitialized = false;
  private pendingNotificationCallbacks: Array<(notification: any) => void> = [];

  /**
   * Register a callback to receive pending notifications
   * This allows screens to get notified of pending notifications before they mount
   */
  onPendingNotification(callback: (notification: any) => void): () => void {
    this.pendingNotificationCallbacks.push(callback);
    
    return () => {
      const index = this.pendingNotificationCallbacks.indexOf(callback);
      if (index > -1) {
        this.pendingNotificationCallbacks.splice(index, 1);
      }
    };
  }

  /**
   * Initialize app on startup
   * - Consume any pending notifications from when app was closed
   * - This should be called as early as possible in app lifecycle
   */
  async initializeApp(): Promise<void> {
    if (this.isInitialized) {
      console.log('🚀 AppInitialization: Already initialized, skipping');
      return;
    }

    try {
      console.log('🚀 AppInitialization: Starting app initialization');
      
      // Request notification permission (Android 13+)
      await this.requestNotificationPermission();

      // NOTE: pending notifications are drained by DashboardScreen (which owns
      // the persistent list). We intentionally do NOT consume them here to
      // avoid a race that could swallow a notification before the list mounts.

      this.isInitialized = true;
      console.log('🚀 AppInitialization: App initialization complete');
    } catch (error) {
      console.error('🚀 AppInitialization: Error during app initialization:', error);
      // Don't throw - allow app to continue even if initialization fails
    }
  }

  /**
   * Request notification permission on Android 13+
   */
  private async requestNotificationPermission(): Promise<void> {
    try {
      if (!FirebaseMessaging || !FirebaseMessaging.requestNotificationPermission) {
        console.log('🚀 AppInitialization: Notification permission request not available');
        return;
      }

      const granted = await FirebaseMessaging.requestNotificationPermission();
      if (granted) {
        console.log('🚀 AppInitialization: Notification permission granted');
      } else {
        console.warn('🚀 AppInitialization: Notification permission denied');
      }
    } catch (error) {
      console.error('🚀 AppInitialization: Error requesting notification permission:', error);
    }
  }

  /**
   * Consume pending notifications that were saved while app was closed
   * This handles notifications that arrived when:
   * 1. App was force-closed
   * 2. App was killed by system
   * 3. React Native bridge wasn't ready yet
   */
  private async consumePendingNotificationsOnStartup(): Promise<void> {
    try {
      console.log('🚀 AppInitialization: Checking for pending notifications from when app was closed');
      
      const pendingNotification = await FCMService.consumePendingNotification();
      
      if (pendingNotification) {
        console.log('🚀 AppInitialization: Found pending notification at startup:', 
          pendingNotification?.data?.notification_id || pendingNotification?.notification_id || 'no-id');
        
        // Emit the notification as if it was just received
        // This allows any active listeners to process it
        this.emitNotificationEvent(pendingNotification);
        
        // Also call any registered callbacks
        this.pendingNotificationCallbacks.forEach(callback => {
          try {
            callback(pendingNotification);
          } catch (error) {
            console.error('🚀 AppInitialization: Error in pending notification callback:', error);
          }
        });
      } else {
        console.log('🚀 AppInitialization: No pending notifications found');
      }
    } catch (error) {
      console.error('🚀 AppInitialization: Error consuming pending notifications:', error);
    }
  }

  /**
   * Emit notification event through the native module's event emitter
   * This allows listeners registered via FCMService.onNotificationReceived to receive the notification
   */
  private emitNotificationEvent(notification: any): void {
    try {
      if (!FirebaseMessaging || !FirebaseMessaging.emitNotificationEvent) {
        console.log('🚀 AppInitialization: emitNotificationEvent not available, event will be processed by direct callbacks');
        return;
      }

      FirebaseMessaging.emitNotificationEvent('onNotificationReceived', notification);
      console.log('🚀 AppInitialization: Emitted pending notification event to native bridge');
    } catch (error) {
      console.warn('🚀 AppInitialization: Error emitting notification event via native bridge:', error);
    }
  }
}

export default new AppInitializationService();

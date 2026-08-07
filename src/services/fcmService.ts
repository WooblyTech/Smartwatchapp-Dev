import { NativeModules, NativeEventEmitter } from 'react-native';

const { FirebaseMessaging } = NativeModules;

class FCMService {
  private eventEmitter: NativeEventEmitter | null = null;
  private subscribedTopics: Set<string> = new Set();

  private normalizeNotificationPayload(payload: any): any {
    if (!payload) {
      return payload;
    }

    // Native tap payloads can be flat key/value maps; keep compatibility with existing Dashboard shape.
    const hasNestedData = typeof payload.data === 'object' && payload.data !== null;
    if (hasNestedData) {
      return payload;
    }

    const normalizedData = { ...payload };
    delete normalizedData.title;
    delete normalizedData.body;
    delete normalizedData.from;

    return {
      title: payload.title,
      body: payload.body,
      from: payload.from,
      data: normalizedData,
    };
  }

  constructor() {
    if (FirebaseMessaging) {
      this.eventEmitter = new NativeEventEmitter(FirebaseMessaging);
    }
  }

  /**
   * Get the FCM token for this device
   */
  async getToken(): Promise<string> {
    try {
      console.log('FCM: Getting device token');
      
      if (FirebaseMessaging) {
        const token = await FirebaseMessaging.getToken();
        console.log('FCM: Device token obtained:', token.substring(0, 20) + '...');
        return token;
      } else {
        throw new Error('FirebaseMessaging native module not available');
      }
    } catch (error) {
      console.error('FCM: Error getting token:', error);
      throw error;
    }
  }

  /**
   * Subscribe to device-specific notifications
   * Format: device-{androidId}
   */
  async subscribeToDevice(androidId: string): Promise<void> {
    try {
      const topic = `device-${androidId}`;
      console.log('FCM: Subscribing to device topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.subscribeToTopic(topic);
        this.subscribedTopics.add(topic);
        console.log('FCM: Subscribed to device topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error subscribing to device topic:', error);
      throw error;
    }
  }

  /**
   * Subscribe to restaurant-wide notifications
   * Format: restaurant-{restaurantId}
   */
  async subscribeToRestaurant(restaurantId: number): Promise<void> {
    try {
      const topic = `restaurant-${restaurantId}`;
      console.log('FCM: Subscribing to restaurant topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.subscribeToTopic(topic);
        this.subscribedTopics.add(topic);
        console.log('FCM: Subscribed to restaurant topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error subscribing to restaurant topic:', error);
      throw error;
    }
  }

  /**
   * Subscribe to a custom topic
   */
  async subscribeToTopic(topic: string): Promise<void> {
    try {
      console.log('FCM: Subscribing to custom topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.subscribeToTopic(topic);
        this.subscribedTopics.add(topic);
        console.log('FCM: Subscribed to custom topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error subscribing to custom topic:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from device-specific notifications
   */
  async unsubscribeFromDevice(androidId: string): Promise<void> {
    try {
      const topic = `device-${androidId}`;
      console.log('FCM: Unsubscribing from device topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.unsubscribeFromTopic(topic);
        this.subscribedTopics.delete(topic);
        console.log('FCM: Unsubscribed from device topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error unsubscribing from device topic:', error);
    }
  }

  /**
   * Unsubscribe from restaurant-wide notifications
   */
  async unsubscribeFromRestaurant(restaurantId: number): Promise<void> {
    try {
      const topic = `restaurant-${restaurantId}`;
      console.log('FCM: Unsubscribing from restaurant topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.unsubscribeFromTopic(topic);
        this.subscribedTopics.delete(topic);
        console.log('FCM: Unsubscribed from restaurant topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error unsubscribing from restaurant topic:', error);
    }
  }

  /**
   * Unsubscribe from a custom topic
   */
  async unsubscribeFromTopic(topic: string): Promise<void> {
    try {
      console.log('FCM: Unsubscribing from custom topic:', topic);
      
      if (FirebaseMessaging) {
        await FirebaseMessaging.unsubscribeFromTopic(topic);
        this.subscribedTopics.delete(topic);
        console.log('FCM: Unsubscribed from custom topic successfully');
      }
    } catch (error) {
      console.error('FCM: Error unsubscribing from custom topic:', error);
    }
  }

  /**
   * Clear all topic subscriptions (on logout)
   */
  async clearAllTopics(): Promise<void> {
    try {
      console.log('FCM: Clearing all topic subscriptions');
      
      const unsubscribePromises = Array.from(this.subscribedTopics).map(topic => 
        this.unsubscribeFromTopic(topic)
      );
      
      await Promise.all(unsubscribePromises);
      this.subscribedTopics.clear();
      console.log('FCM: All topic subscriptions cleared successfully');
    } catch (error) {
      console.error('FCM: Error clearing topic subscriptions:', error);
    }
  }

  /**
   * Consume a pending notification captured natively while JS was not running.
   */
  async consumePendingNotification(): Promise<any | null> {
    try {
      if (!FirebaseMessaging || !FirebaseMessaging.consumePendingNotification) {
        return null;
      }

      const payload = await FirebaseMessaging.consumePendingNotification();
      if (!payload) {
        return null;
      }

      const normalized = this.normalizeNotificationPayload(payload);
      console.log('FCM: Consumed pending native notification payload:', normalized);
      return normalized;
    } catch (error) {
      console.error('FCM: Error consuming pending notification payload:', error);
      return null;
    }
  }

  /**
   * Drain ALL pending notifications captured natively while the app was
   * closed or backgrounded. Returns them oldest-first.
   */
  async consumePendingNotifications(): Promise<any[]> {
    try {
      if (!FirebaseMessaging || !FirebaseMessaging.consumePendingNotifications) {
        // Fall back to the single-item API if the queue method isn't available.
        const single = await this.consumePendingNotification();
        return single ? [single] : [];
      }

      const payloads = await FirebaseMessaging.consumePendingNotifications();
      if (!Array.isArray(payloads) || payloads.length === 0) {
        return [];
      }

      const normalized = payloads.map((p: any) => this.normalizeNotificationPayload(p));
      console.log('FCM: Consumed', normalized.length, 'pending native notification(s)');
      return normalized;
    } catch (error) {
      console.error('FCM: Error consuming pending notifications:', error);
      return [];
    }
  }

  /**
   * Listen for notification received
   */
  onNotificationReceived(callback: (notification: any) => void): () => void {
    if (!this.eventEmitter) {
      console.warn('FCM: Event emitter not available');
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      'onNotificationReceived',
      (notification) => {
        const normalized = this.normalizeNotificationPayload(notification);
        console.log('FCM: Notification received:', normalized);
        callback(normalized);
      }
    );

    return () => {
      subscription.remove();
    };
  }

  /**
   * Listen for notification tapped
   */
  onNotificationTapped(callback: (notification: any) => void): () => void {
    if (!this.eventEmitter) {
      console.warn('FCM: Event emitter not available');
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      'onNotificationTapped',
      (notification) => {
        const normalized = this.normalizeNotificationPayload(notification);
        console.log('FCM: Notification tapped:', normalized);
        callback(normalized);
      }
    );

    return () => {
      subscription.remove();
    };
  }

  /**
   * Get list of currently subscribed topics
   */
  getSubscribedTopics(): string[] {
    return Array.from(this.subscribedTopics);
  }
}

export default new FCMService();
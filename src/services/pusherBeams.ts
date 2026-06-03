import { NativeModules, NativeEventEmitter } from 'react-native';

const { PushNotifications } = NativeModules;

class PusherBeamsService {
  private eventEmitter: NativeEventEmitter | null = null;
  private isInitialized: boolean = false;

  constructor() {
    if (PushNotifications) {
      this.eventEmitter = new NativeEventEmitter(PushNotifications);
    }
  }

  /**
   * Initialize Pusher Beams with instance ID
   */
  async initialize(instanceId: string): Promise<void> {
    try {
      console.log('PusherBeams: Initializing with instance ID:', instanceId);
      
      if (PushNotifications) {
        await PushNotifications.start(instanceId);
        this.isInitialized = true;
        console.log('PusherBeams: Initialized successfully');
      } else {
        console.error('PusherBeams: Native module not available');
      }
    } catch (error) {
      console.error('PusherBeams: Initialization error:', error);
      throw error;
    }
  }

  /**
   * Subscribe to device-specific notifications
   * Format: device-{androidId}
   */
  async subscribeToDevice(androidId: string): Promise<void> {
    try {
      const interest = `device-${androidId}`;
      console.log('PusherBeams: Subscribing to device interest:', interest);
      
      if (PushNotifications) {
        await PushNotifications.addDeviceInterest(interest);
        console.log('PusherBeams: Subscribed to device interest successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error subscribing to device interest:', error);
      throw error;
    }
  }

  /**
   * Subscribe to restaurant-wide notifications
   * Format: restaurant-{restaurantId}
   */
  async subscribeToRestaurant(restaurantId: number): Promise<void> {
    try {
      const interest = `restaurant-${restaurantId}`;
      console.log('PusherBeams: Subscribing to restaurant interest:', interest);
      
      if (PushNotifications) {
        await PushNotifications.addDeviceInterest(interest);
        console.log('PusherBeams: Subscribed to restaurant interest successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error subscribing to restaurant interest:', error);
      throw error;
    }
  }

  /**
   * Add a custom device interest
   */
  async addDeviceInterest(interest: string): Promise<void> {
    try {
      console.log('PusherBeams: Adding custom device interest:', interest);
      
      if (PushNotifications) {
        await PushNotifications.addDeviceInterest(interest);
        console.log('PusherBeams: Added custom device interest successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error adding custom device interest:', error);
      throw error;
    }
  }

  /**
   * Unsubscribe from device-specific notifications
   */
  async unsubscribeFromDevice(androidId: string): Promise<void> {
    try {
      const interest = `device-${androidId}`;
      console.log('PusherBeams: Unsubscribing from device interest:', interest);
      
      if (PushNotifications) {
        await PushNotifications.removeDeviceInterest(interest);
        console.log('PusherBeams: Unsubscribed from device interest successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error unsubscribing from device interest:', error);
    }
  }

  /**
   * Unsubscribe from restaurant-wide notifications
   */
  async unsubscribeFromRestaurant(restaurantId: number): Promise<void> {
    try {
      const interest = `restaurant-${restaurantId}`;
      console.log('PusherBeams: Unsubscribing from restaurant interest:', interest);
      
      if (PushNotifications) {
        await PushNotifications.removeDeviceInterest(interest);
        console.log('PusherBeams: Unsubscribed from restaurant interest successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error unsubscribing from restaurant interest:', error);
    }
  }

  /**
   * Clear all interests (on logout)
   */
  async clearAllInterests(): Promise<void> {
    try {
      console.log('PusherBeams: Clearing all interests');
      
      if (PushNotifications) {
        await PushNotifications.clearAllDeviceInterests();
        console.log('PusherBeams: All interests cleared successfully');
      }
    } catch (error) {
      console.error('PusherBeams: Error clearing interests:', error);
    }
  }

  /**
   * Listen for notification received
   */
  onNotificationReceived(callback: (notification: any) => void): () => void {
    if (!this.eventEmitter) {
      console.warn('PusherBeams: Event emitter not available');
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      'onNotificationReceived',
      (notification) => {
        console.log('PusherBeams: Notification received:', notification);
        callback(notification);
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
      console.warn('PusherBeams: Event emitter not available');
      return () => {};
    }

    const subscription = this.eventEmitter.addListener(
      'onNotificationTapped',
      (notification) => {
        console.log('PusherBeams: Notification tapped:', notification);
        callback(notification);
      }
    );

    return () => {
      subscription.remove();
    };
  }

  /**
   * Get current device interests
   */
  async getDeviceInterests(): Promise<string[]> {
    try {
      if (PushNotifications) {
        const interests = await PushNotifications.getDeviceInterests();
        console.log('PusherBeams: Current interests:', interests);
        return interests;
      }
      return [];
    } catch (error) {
      console.error('PusherBeams: Error getting device interests:', error);
      return [];
    }
  }
}

export default new PusherBeamsService();
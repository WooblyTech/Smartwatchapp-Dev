import { NativeModules, Platform } from 'react-native';

const { ScreenWakeModule } = NativeModules;

/**
 * Screen Wake Service
 * Controls screen wake functionality for notifications
 * Ensures the screen turns on when important notifications arrive
 */
class ScreenWakeService {
  /**
   * Wake up the screen for a specified duration
   * @param durationSeconds - How long to keep screen on (default: 30 seconds)
   * @returns Promise<boolean> - Success status
   */
  async wakeScreen(durationSeconds: number = 30): Promise<boolean> {
    if (Platform.OS !== 'android' || !ScreenWakeModule) {
      console.warn('ScreenWake: Not available on this platform');
      return false;
    }

    try {
      console.log(`ScreenWake: Waking screen for ${durationSeconds} seconds`);
      await ScreenWakeModule.wakeUpScreen(durationSeconds);
      return true;
    } catch (error) {
      console.error('ScreenWake: Error waking screen:', error);
      return false;
    }
  }

  /**
   * Wake screen for urgent notifications (longer duration)
   */
  async wakeForUrgent(): Promise<boolean> {
    return this.wakeScreen(60); // 60 seconds for urgent
  }

  /**
   * Wake screen for normal notifications
   */
  async wakeForNormal(): Promise<boolean> {
    return this.wakeScreen(30); // 30 seconds for normal
  }

  /**
   * Wake screen for info notifications (shorter duration)
   */
  async wakeForInfo(): Promise<boolean> {
    return this.wakeScreen(15); // 15 seconds for info
  }

  /**
   * Keep screen on indefinitely
   */
  async keepScreenOn(): Promise<boolean> {
    if (Platform.OS !== 'android' || !ScreenWakeModule) {
      console.warn('ScreenWake: Not available on this platform');
      return false;
    }

    try {
      console.log('ScreenWake: Keeping screen on indefinitely');
      await ScreenWakeModule.keepScreenOn();
      return true;
    } catch (error) {
      console.error('ScreenWake: Error keeping screen on:', error);
      return false;
    }
  }

  /**
   * Allow screen to turn off normally
   */
  async allowScreenOff(): Promise<boolean> {
    if (Platform.OS !== 'android' || !ScreenWakeModule) {
      console.warn('ScreenWake: Not available on this platform');
      return false;
    }

    try {
      console.log('ScreenWake: Allowing screen to turn off');
      await ScreenWakeModule.allowScreenOff();
      return true;
    } catch (error) {
      console.error('ScreenWake: Error allowing screen off:', error);
      return false;
    }
  }

  /**
   * Check if screen wake module is available
   */
  isAvailable(): boolean {
    return Platform.OS === 'android' && ScreenWakeModule !== undefined;
  }
}

export default new ScreenWakeService();

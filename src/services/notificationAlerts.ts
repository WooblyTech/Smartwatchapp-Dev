import { Vibration, Platform } from 'react-native';

/**
 * Notification Alerts Service
 * Handles vibration patterns and alerts for different notification types
 * Ensures notifications are noticed even when screen is off
 */
class NotificationAlertsService {
  // Vibration patterns (in milliseconds)
  // Pattern: [wait, vibrate, wait, vibrate, ...]
  private readonly VIBRATION_PATTERNS = {
    urgent: [0, 400, 200, 400, 200, 400, 200, 400], // Long, repeated bursts
    normal: [0, 200, 100, 200], // Double pulse
    info: [0, 100], // Single short pulse
  };

  /**
   * Trigger vibration alert based on notification type
   * @param type - Type of notification (urgent, normal, info)
   * @param repeat - Number of times to repeat the pattern (default: 1)
   */
  vibrateForNotification(type: 'urgent' | 'normal' | 'info', repeat: number = 1): void {
    try {
      const pattern = this.VIBRATION_PATTERNS[type] || this.VIBRATION_PATTERNS.normal;
      
      if (Platform.OS === 'android') {
        // On Android, vibrate with the pattern
        // For urgent, repeat 2 times; for others, vibrate once
        const repeatCount = type === 'urgent' ? 2 : repeat;
        
        if (repeatCount > 1) {
          // Vibrate multiple times with delay
          for (let i = 0; i < repeatCount; i++) {
            setTimeout(() => {
              Vibration.vibrate(pattern);
            }, i * (this.getTotalPatternDuration(pattern) + 500)); // Add 500ms gap
          }
        } else {
          Vibration.vibrate(pattern);
        }
        
        console.log(`NotificationAlerts: Vibrating for ${type} notification`);
      }
    } catch (error) {
      console.error('NotificationAlerts: Error vibrating:', error);
    }
  }

  /**
   * Trigger strong vibration for urgent notifications
   * Longer and more noticeable
   *
   * NOTE: no in-app sound here on purpose. The FCM notification channel already
   * plays a tone, so adding one produced a double sound.
   */
  vibrateUrgent(): void {
    this.vibrateForNotification('urgent', 1);
  }

  /**
   * Trigger normal vibration for regular notifications
   */
  vibrateNormal(): void {
    this.vibrateForNotification('normal', 1);
  }

  /**
   * Trigger subtle vibration for info notifications
   */
  vibrateInfo(): void {
    this.vibrateForNotification('info', 1);
  }

  /**
   * Cancel all vibrations
   */
  cancelVibration(): void {
    try {
      Vibration.cancel();
      console.log('NotificationAlerts: Vibration cancelled');
    } catch (error) {
      console.error('NotificationAlerts: Error cancelling vibration:', error);
    }
  }

  /**
   * Custom vibration pattern
   * @param pattern - Array of durations in milliseconds
   */
  vibrateCustom(pattern: number[]): void {
    try {
      if (Platform.OS === 'android') {
        Vibration.vibrate(pattern);
        console.log('NotificationAlerts: Custom vibration triggered');
      }
    } catch (error) {
      console.error('NotificationAlerts: Error with custom vibration:', error);
    }
  }

  /**
   * Calculate total duration of a vibration pattern
   * @param pattern - Vibration pattern array
   * @returns Total duration in milliseconds
   */
  private getTotalPatternDuration(pattern: number[]): number {
    return pattern.reduce((sum, duration) => sum + duration, 0);
  }

  /**
   * Test vibration to verify it's working
   */
  testVibration(): void {
    console.log('NotificationAlerts: Testing vibration...');
    // Sequential test of all patterns
    this.vibrateInfo();
    setTimeout(() => this.vibrateNormal(), 1500);
    setTimeout(() => this.vibrateUrgent(), 3500);
  }
}

export default new NotificationAlertsService();

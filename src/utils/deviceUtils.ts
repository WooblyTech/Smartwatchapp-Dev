import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';
import type { DeviceInfoModuleType } from '../types';

const { DeviceInfoModule } = NativeModules as { DeviceInfoModule: DeviceInfoModuleType };

/**
 * Get the REAL Android ID from the device
 * This uses Settings.Secure.ANDROID_ID which:
 * - Persists across app reinstalls
 * - Persists across factory resets (Android 8+)
 * - Is unique per device per app signing key
 * - Only changes on factory reset (pre-Android 8) or when the app signing key changes
 */
export const getAndroidId = async (): Promise<string> => {
  try {
    // Get the real Android ID from native module
    const androidId = await DeviceInfoModule.getAndroidId();
    
    if (androidId && androidId.length > 0) {
      console.log('DeviceUtils: Retrieved REAL Android ID from device:', androidId);
      return androidId;
    } else {
      throw new Error('Empty Android ID received from native module');
    }
  } catch (error) {
    console.error('Error getting Android ID from native module:', error);
    
    // Fallback: try to get from AsyncStorage (for backward compatibility)
    try {
      let storedId = await AsyncStorage.getItem('android_id_fallback');
      if (!storedId) {
        storedId = `fallback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('android_id_fallback', storedId);
        console.warn('DeviceUtils: Using fallback ID (native module failed):', storedId);
      }
      return storedId;
    } catch (fallbackError) {
      console.error('DeviceUtils: Even fallback failed:', fallbackError);
      return `emergency_${Date.now()}`;
    }
  }
};

/**
 * Get device model name
 */
export const getDeviceModel = async (): Promise<string> => {
  try {
    return await DeviceInfoModule.getDeviceModel();
  } catch (error) {
    console.error('Error getting device model:', error);
    return 'Unknown';
  }
};

/**
 * Get device manufacturer
 */
export const getDeviceManufacturer = async (): Promise<string> => {
  try {
    return await DeviceInfoModule.getDeviceManufacturer();
  } catch (error) {
    console.error('Error getting manufacturer:', error);
    return 'Unknown';
  }
};

/**
 * Check if user is authenticated (has JWT token)
 */
export const isAuthenticated = async (): Promise<boolean> => {
  try {
    const token = await AsyncStorage.getItem('jwt_token');
    return !!token;
  } catch (error) {
    return false;
  }
};

/**
 * Get stored server code
 */
export const getServerCode = async (): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem('server_code');
  } catch (error) {
    return null;
  }
};

/**
 * Clear authentication data (keeps android_id persistent)
 */
export const clearAuthData = async (): Promise<void> => {
  try {
    await AsyncStorage.multiRemove(['jwt_token', 'server_code']);
    console.log('DeviceUtils: Cleared auth data (keeping android_id persistent)');
  } catch (error) {
    console.error('Error clearing auth data:', error);
  }
};

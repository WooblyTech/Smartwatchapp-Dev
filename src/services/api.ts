import axios, { AxiosInstance, AxiosError } from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '@env';

// API Configuration - Using environment variable
const BASE_URL =  'https://apidev.mywoobly.com/api/v1';

// Default JWT token for smartwatch endpoints
// Note: This should be configured based on your backend setup
const DEFAULT_JWT_TOKEN = 'your-smartwatch-jwt-token'; // Replace with actual token from backend

class ApiService {
  private api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL: BASE_URL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add request interceptor to inject JWT token
    this.api.interceptors.request.use(
      async (config) => {
        // Get token from AsyncStorage or use default
        let token = await AsyncStorage.getItem('jwt_token');
        
        // If no token stored, use default token for initial registration check
        if (!token) {
          token = DEFAULT_JWT_TOKEN;
        }
        
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        
        console.log('ApiService: Request:', config.method?.toUpperCase(), config.url);
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Add response interceptor for error handling
    this.api.interceptors.response.use(
      (response) => {
        console.log('ApiService: Response:', response.status, response.config.url);
        return response;
      },
      async (error: AxiosError) => {
        console.error('ApiService: Error:', error.response?.status, error.config?.url);
        
        if (error.response?.status === 401) {
          // Token expired or invalid
          console.log('ApiService: Unauthorized - clearing auth data (keeping android_id)');
          await AsyncStorage.multiRemove(['jwt_token', 'server_code']);
        }
        return Promise.reject(error);
      }
    );
  }

  /**
   * Set JWT token for API authentication
   */
  async setJwtToken(token: string) {
    await AsyncStorage.setItem('jwt_token', token);
  }

  // Check if smartwatch is registered
  async checkRegistration(androidId: string) {
    try {
      console.log('ApiService: checkRegistration - androidId:', androidId);
      const response = await this.api.post('/smartwatch/registration/check-registration', {
        android_id: androidId,
      });
      console.log('ApiService: checkRegistration response:', response.data);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('ApiService: checkRegistration error:', error.response?.data);
        return {
          success: false,
          message: error.response?.data?.message || 'Registration check failed',
        };
      }
      throw error;
    }
  }

  // Server login with 2-digit code
  async login(androidId: string, serverCode: string, fcm_token?: string) {
    try {
      console.log('ApiService: login - androidId:', androidId, 'serverCode:', serverCode, 'fcm_token length:', fcm_token?.length || 0);
      if (fcm_token) {
        console.log('ApiService: FCM token preview:', fcm_token.substring(0, 20) + '...' + fcm_token.substring(-10));
      }
      
      const loginData: any = {
        android_id: androidId,
        server_code: serverCode,
      };

      // Include FCM token if provided
      if (fcm_token) {
        loginData.fcm_token = fcm_token;
        console.log('ApiService: Including FCM token in login request');
      }

      const response = await this.api.post('/smartwatch/registration/login', loginData);
      
      console.log('ApiService: login response:', response.data);
      
      if (response.data.success && response.data.smartwatch) {
        // Save server code, android_id, and server name for future reference
        await AsyncStorage.setItem('server_code', serverCode);
        await AsyncStorage.setItem('android_id', androidId);
        
        // Save server name if available
        if (response.data.user?.username) {
          await AsyncStorage.setItem('server_name', response.data.user.username);
          console.log('ApiService: Saved server_name to AsyncStorage:', response.data.user.username);
        }
        
        console.log('ApiService: Saved server_code and android_id to AsyncStorage');
      }
      
      return response.data;
    } catch (error) {
      console.error('ApiService: login error:', error);
      throw error;
    }
  }

  // Alias for serverLogin
  async serverLogin(androidId: string, serverCode: string, fcm_token?: string) {
    return this.login(androidId, serverCode, fcm_token);
  }

  // Logout
  async logout(androidId: string) {
    try {
      console.log('ApiService: logout - androidId:', androidId);
      const response = await this.api.post('/smartwatch/registration/logout', {
        android_id: androidId,
      });
      
      console.log('ApiService: logout response:', response.data);
      
      // Clear local storage after successful logout
      if (response.data.success) {
        await AsyncStorage.multiRemove(['server_code', 'server_name']);
        console.log('ApiService: Cleared server_code and server_name from AsyncStorage (keeping android_id)');
      }
      
      return response.data;
    } catch (error) {
      console.error('ApiService: logout error:', error);
      // Clear local storage even if API call fails
      await AsyncStorage.multiRemove(['server_code', 'server_name']);
      console.log('ApiService: Cleared server_code and server_name despite error (keeping android_id)');
      throw error;
    }
  }

  // Update FCM token
  async updateFcmToken(androidId: string, fcm_token: string) {
    try {
      console.log('ApiService: updateFcmToken - androidId:', androidId, 'token length:', fcm_token.length);
      const response = await this.api.post('/smartwatch/update-fcm-token', {
        android_id: androidId,
        fcm_token: fcm_token,
      });
      console.log('ApiService: updateFcmToken response:', response.data);
      return response.data;
    } catch (error) {
      console.error('ApiService: Failed to update FCM token:', error);
      return { success: false };
    }
  }

  // Register device for FCM notifications (includes topics)
  async registerFcmDevice(androidId: string, fcm_token: string, restaurantId?: number) {
    try {
      console.log('ApiService: registerFcmDevice - androidId:', androidId, 'restaurantId:', restaurantId);
      const response = await this.api.post('/smartwatch/fcm/register-device', {
        android_id: androidId,
        fcm_token: fcm_token,
        restaurant_id: restaurantId,
        topics: [
          'hello',
          `device-${androidId}`,
          ...(restaurantId ? [`restaurant-${restaurantId}`] : [])
        ]
      });
      console.log('ApiService: registerFcmDevice response:', response.data);
      return response.data;
    } catch (error) {
      console.error('ApiService: Failed to register FCM device:', error);
      return { success: false };
    }
  }

  // Send test notification to device
  async sendTestNotification(androidId: string) {
    try {
      console.log('ApiService: sendTestNotification - androidId:', androidId);
      const response = await this.api.post('/smartwatch/fcm/test-notification', {
        android_id: androidId,
      });
      console.log('ApiService: sendTestNotification response:', response.data);
      return response.data;
    } catch (error) {
      console.error('ApiService: Failed to send test notification:', error);
      return { success: false };
    }
  }

  // Get active service calls
  async getServiceCalls() {
    try {
      const response = await this.api.get('/smartwatch/service-calls');
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to fetch service calls',
        };
      }
      throw error;
    }
  }

  /**
   * Fetch this device's active notifications from the backend (source of truth).
   * Called on app open / foreground so the dashboard is always accurate even if
   * an FCM push was missed while the app was backgrounded or killed.
   */
  async getActiveNotifications(androidId: string) {
    try {
      const response = await this.api.post('/smartwatch/notifications/active', {
        android_id: androidId,
      });
      return response.data; // { success, notifications: [...] }
    } catch (error) {
      if (axios.isAxiosError(error)) {
        console.error('ApiService: getActiveNotifications error:', error.response?.status);
        return {
          success: false,
          notifications: [],
          message: error.response?.data?.error || 'Failed to fetch notifications',
        };
      }
      throw error;
    }
  }

  /** Acknowledge a notification so other watches stop showing it. */
  async acknowledgeNotification(notificationId: string, serverCode?: string) {
    try {
      const response = await this.api.post(
        `/smartwatch/notifications/${notificationId}/acknowledge`,
        { server_code: serverCode }
      );
      return response.data;
    } catch (error) {
      return { success: false };
    }
  }

  /** Mark a notification completed. */
  async completeNotification(notificationId: string) {
    try {
      const response = await this.api.post(
        `/smartwatch/notifications/${notificationId}/complete`
      );
      return response.data;
    } catch (error) {
      return { success: false };
    }
  }

  // Acknowledge service call
  async acknowledgeCall(callId: number) {
    try {
      const response = await this.api.post(`/smartwatch/service-calls/${callId}/acknowledge`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to acknowledge call',
        };
      }
      throw error;
    }
  }

  // Complete service call
  async completeCall(callId: number) {
    try {
      const response = await this.api.post(`/smartwatch/service-calls/${callId}/complete`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error)) {
        return {
          success: false,
          message: error.response?.data?.message || 'Failed to complete call',
        };
      }
      throw error;
    }
  }
}

export default new ApiService();
// TypeScript types for the SmartWatch Service App

// Native Module Types
export interface DeviceInfoModuleType {
  getAndroidId(): Promise<string>;
  getDeviceModel(): Promise<string>;
  getDeviceManufacturer(): Promise<string>;
}

export interface Smartwatch {
  smartwatch_id: number;
  restaurant_id: number;
  android_id: string;
  server_code: string | null;
  fcm_token: string;
  created_at: string;
  updated_at: string;
}

export interface CheckRegistrationRequest {
  android_id: string;
}

export interface CheckRegistrationResponse {
  success: boolean;
  message: string;
  smartwatch?: Smartwatch;
}

export interface LoginRequest {
  android_id: string;
  server_code: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  smartwatch?: Smartwatch;
  token?: string;
  user?: {
    username: string;
    user_id: number;
  };
  server?: {
    server_id: number;
    name: string;
    restaurant_id: number;
  };
}

export interface ServiceCall {
  id: number;
  table_number: string;
  table_id: number;
  call_type: 'service' | 'urgent' | 'bill';
  status: 'pending' | 'active' | 'completed';
  created_at: string;
  waiter_name?: string;
}

export interface NotificationPayload {
  table_number: string;
  table_id: number;
  call_type: string;
  restaurant_name: string;
  timestamp: string;
}

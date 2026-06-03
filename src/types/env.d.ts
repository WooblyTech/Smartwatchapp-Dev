/**
 * Environment Variable Types
 * Create a .env file in the root directory with these variables
 * 
 * Required variables:
 * - API_BASE_URL: Backend API base URL (e.g., https://api.example.com/api/v1)
 * - PUSHER_BEAMS_INSTANCE_ID: Pusher Beams instance ID for push notifications
 * 
 * Note: The API requires JWT authentication. Configure the default JWT token
 * in src/services/api.ts (DEFAULT_JWT_TOKEN constant)
 */
declare module '@env' {
  export const API_BASE_URL: string;
  export const PUSHER_BEAMS_INSTANCE_ID: string;
}

# JWT Token Configuration Guide

## Important: JWT Authentication Required

All smartwatch API endpoints require JWT authentication. You need to configure the JWT token before the app can communicate with your backend.

## Configuration Steps

### Step 1: Get JWT Token from Backend

Contact your backend team to obtain the JWT token for smartwatch authentication. This token should have permissions to access the smartwatch registration endpoints.

### Step 2: Update the API Service

Open `src/services/api.ts` and locate line 10-11:

```typescript
// Default JWT token for smartwatch endpoints
// Note: This should be configured based on your backend setup
const DEFAULT_JWT_TOKEN = 'your-smartwatch-jwt-token'; // Replace with actual token from backend
```

Replace `'your-smartwatch-jwt-token'` with your actual JWT token:

```typescript
const DEFAULT_JWT_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...'; // Your actual token
```

### Step 3: Alternative - Environment Variable (Recommended for Production)

For better security in production, you can use an environment variable:

1. Add to `.env` file:
```env
API_BASE_URL=https://your-backend-url.com/api/v1
PUSHER_BEAMS_INSTANCE_ID=your-pusher-beams-instance-id
JWT_TOKEN=your-actual-jwt-token-here
```

2. Update `src/types/env.d.ts`:
```typescript
declare module '@env' {
  export const API_BASE_URL: string;
  export const PUSHER_BEAMS_INSTANCE_ID: string;
  export const JWT_TOKEN: string;  // Add this line
}
```

3. Update `src/services/api.ts`:
```typescript
import { API_BASE_URL, JWT_TOKEN } from '@env';

// Use environment variable or fallback
const DEFAULT_JWT_TOKEN = JWT_TOKEN || 'fallback-token-for-development';
```

## How JWT Token is Used

The API service automatically injects the JWT token into all API requests:

```typescript
// In api.ts request interceptor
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
    
    return config;
  }
);
```

## Token Flow

1. **Initial Registration Check**: Uses `DEFAULT_JWT_TOKEN`
2. **After Login**: Can optionally update to a device-specific token
3. **All API Requests**: Automatically include `Authorization: Bearer {token}` header
4. **401 Unauthorized**: Automatically clears stored token and data

## Backend Requirements

Your backend must:

1. ✅ Accept JWT token in Authorization header: `Bearer {token}`
2. ✅ Validate JWT token for all smartwatch endpoints
3. ✅ Return 401 status code for invalid/expired tokens
4. ✅ Support the following endpoints with JWT auth:
   - `POST /smartwatch/registration/check-registration`
   - `POST /smartwatch/registration/login`
   - `POST /smartwatch/registration/logout`

## Security Best Practices

### Development:
- Use a development/testing JWT token
- Can hardcode in `api.ts` for quick testing

### Production:
- ✅ Use environment variables (`.env` file)
- ✅ Never commit JWT tokens to version control
- ✅ Add `.env` to `.gitignore`
- ✅ Use different tokens for dev/staging/production
- ✅ Implement token refresh mechanism if needed
- ✅ Use short-lived tokens with refresh capability

## Troubleshooting

### Issue: "401 Unauthorized" errors
**Solution**: 
- Check if JWT token is correct
- Verify token hasn't expired
- Confirm backend is validating token correctly
- Check Authorization header format: `Bearer {token}` (note the space)

### Issue: "Registration check failed"
**Solution**:
- Verify `DEFAULT_JWT_TOKEN` is set correctly
- Check network connectivity
- Verify API_BASE_URL is correct
- Check backend logs for JWT validation errors

### Issue: Token expired
**Solution**:
- Update `DEFAULT_JWT_TOKEN` with new token
- Implement token refresh logic if backend supports it

## Example Backend JWT Configuration

If using Node.js + Express:

```javascript
const jwt = require('jsonwebtoken');

// Generate JWT token for smartwatch
const smartwatchToken = jwt.sign(
  { 
    type: 'smartwatch',
    permissions: ['registration', 'notifications']
  },
  process.env.JWT_SECRET,
  { expiresIn: '365d' } // Long-lived for smartwatch
);

console.log('Smartwatch JWT Token:', smartwatchToken);
```

## Verification Steps

1. ✅ JWT token configured in `api.ts`
2. ✅ Backend accepts token and validates correctly
3. ✅ Test registration check with token
4. ✅ Test login with token
5. ✅ Test logout with token
6. ✅ Verify 401 handling works correctly

## Need Help?

Contact your backend team for:
- JWT token generation
- Token validation issues
- Endpoint access problems
- Token expiration configuration

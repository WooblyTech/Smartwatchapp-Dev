#!/bin/bash

# FCM Integration Test Script
# This script helps you test the FCM integration with your backend

echo "🚀 FCM Integration Test Script"
echo "=============================="

# Configuration
API_BASE_URL="https://api.mywoobly.com/api/v1"  # Update with your API URL
JWT_TOKEN="your-smartwatch-jwt-token"           # Update with your JWT token
ANDROID_ID="android_1764284533621_pgchwetfg"    # Example Android ID

echo "📋 Configuration:"
echo "  API Base URL: $API_BASE_URL"
echo "  Android ID: $ANDROID_ID"
echo ""

# Test 1: Register FCM Device
echo "🔧 Test 1: Register FCM Device"
echo "------------------------------"

curl -s -X POST "$API_BASE_URL/smartwatch/fcm/register-device" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "android_id": "'$ANDROID_ID'",
    "fcm_token": "test_fcm_token_1234567890",
    "restaurant_id": 3,
    "topics": ["hello", "device-'$ANDROID_ID'", "restaurant-3"]
  }' | jq '.'

echo ""

# Test 2: Send Test Notification
echo "📱 Test 2: Send Test Notification"
echo "---------------------------------"

curl -s -X POST "$API_BASE_URL/smartwatch/fcm/test-notification" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "android_id": "'$ANDROID_ID'"
  }' | jq '.'

echo ""

# Test 3: Send Service Call Notification
echo "🔔 Test 3: Send Service Call Notification"
echo "----------------------------------------"

curl -s -X POST "$API_BASE_URL/smartwatch/service-calls/notify" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "restaurant_id": 3,
    "table_number": "T09",
    "message": "Customer needs assistance",
    "android_id": "'$ANDROID_ID'"
  }' | jq '.'

echo ""

# Test 4: Direct FCM API Test (if you have FCM Server Key)
echo "🔥 Test 4: Direct FCM API Test"
echo "------------------------------"
echo "To test direct FCM API, you need your FCM Server Key:"
echo ""
echo "curl -X POST https://fcm.googleapis.com/fcm/send \\"
echo "  -H \"Authorization: key=YOUR_FCM_SERVER_KEY\" \\"
echo "  -H \"Content-Type: application/json\" \\"
echo "  -d '{"
echo "    \"to\": \"/topics/hello\","
echo "    \"notification\": {"
echo "      \"title\": \"Direct FCM Test\","
echo "      \"body\": \"This is a direct FCM API test\""
echo "    }"
echo "  }'"

echo ""
echo "✅ Integration tests completed!"
echo ""
echo "📝 Next Steps:"
echo "  1. Update API_BASE_URL and JWT_TOKEN in this script"
echo "  2. Implement the backend endpoints shown in BACKEND_FCM_INTEGRATION.md"
echo "  3. Test with your actual React Native app"
echo "  4. Monitor logs for FCM token registration and notification delivery"
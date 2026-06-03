import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { getAndroidId } from '../utils/deviceUtils';
import ApiService from '../services/api';
import FCMService from '../services/fcmService';

interface LoginScreenProps {
  navigation: any;
  route: any;
}

/**
 * Login Screen (SignIn Screen)
 * Server enters 2-digit login code
 * Flow: After successful login → Navigate to Dashboard (Notifications)
 * Standard mobile app layout
 */
const LoginScreen: React.FC<LoginScreenProps> = ({ navigation, route }) => {
  console.log('LoginScreen: Component rendered');
  console.log('LoginScreen: Route params:', route.params);
  
  const [digit1, setDigit1] = useState('');
  const [digit2, setDigit2] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [androidId, setAndroidId] = useState('');
  const [fcm_token, setFcm_token] = useState('');

  const digit1Ref = useRef<TextInput>(null);
  const digit2Ref = useRef<TextInput>(null);

  useEffect(() => {
    console.log('LoginScreen: useEffect - loading Android ID and FCM token');
    loadAndroidId();
    loadFcmToken();
    // Auto-focus first digit
    setTimeout(() => digit1Ref.current?.focus(), 300);
  }, []);

  const loadAndroidId = async () => {
    try {
      // Try to get Android ID from route params first
      const routeAndroidId = route.params?.androidId;
      if (routeAndroidId) {
        console.log('LoginScreen: Using Android ID from route params:', routeAndroidId);
        setAndroidId(routeAndroidId);
      } else {
        // Fallback to getting it from device
        const deviceId = await getAndroidId();
        console.log('LoginScreen: Got Android ID from device:', deviceId);
        setAndroidId(deviceId);
      }
    } catch (error) {
      console.error('LoginScreen: Error getting Android ID:', error);
    }
  };

  const loadFcmToken = async () => {
    try {
      // Try to get FCM token from route params first
      const routeFcmToken = route.params?.fcm_token;
      if (routeFcmToken) {
        console.log('LoginScreen: Using FCM token from route params, length:', routeFcmToken.length);
        setFcm_token(routeFcmToken);
      } else {
        // Fallback to getting FCM token directly
        console.log('LoginScreen: Getting FCM token for login');
        const token = await FCMService.getToken();
        console.log('LoginScreen: FCM token obtained for login, length:', token.length);
        setFcm_token(token);
      }
    } catch (error) {
      console.error('LoginScreen: Error getting FCM token:', error);
      // Continue without FCM token if there's an error
    }
  };

  const handleDigit1Change = (value: string) => {
    // Only allow numbers
    const numValue = value.replace(/[^0-9]/g, '');
    
    if (numValue.length <= 1) {
      setDigit1(numValue);
      setError('');
      
      // Auto-focus next digit
      if (numValue.length === 1) {
        digit2Ref.current?.focus();
      }
    }
  };

  const handleDigit2Change = (value: string) => {
    // Only allow numbers
    const numValue = value.replace(/[^0-9]/g, '');
    
    if (numValue.length <= 1) {
      setDigit2(numValue);
      setError('');
      
      // Auto-submit when both digits entered
      if (numValue.length === 1 && digit1) {
        handleLogin(digit1 + numValue);
      }
    }
  };

  const handleDigit1KeyPress = (e: any) => {
    if (e.nativeEvent.key === 'Backspace' && !digit1) {
      // Already empty, do nothing
    }
  };

  const handleDigit2KeyPress = (e: any) => {
    if (e.nativeEvent.key === 'Backspace' && !digit2) {
      // Move back to first digit
      digit1Ref.current?.focus();
    }
  };

  const handleLogin = async (serverCode?: string) => {
    const code = serverCode || (digit1 + digit2);
    console.log('LoginScreen: handleLogin - code:', code);
    
    if (code.length !== 2) {
      setError('Please enter 2-digit code');
      return;
    }

    if (!androidId) {
      setError('Device ID not available');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      console.log('LoginScreen: Calling API to login with code:', code, 'and FCM token length:', fcm_token.length);
      const response = await ApiService.login(androidId, code, fcm_token);
      console.log('LoginScreen: API response:', response);

      if (response.success && response.smartwatch) {
        console.log('LoginScreen: Login successful - navigating to Dashboard');
        
        // Extract server name from response
        const serverName = response.user?.username || 'Server';
        console.log('LoginScreen: Server name:', serverName);
        
        // Navigate to Dashboard (Notifications screen)
        setTimeout(() => {
          setIsLoading(false);
          navigation.replace('Dashboard', {
            smartwatchData: response.smartwatch,
            serverCode: code,
            androidId: androidId,
            serverName: serverName,
          });
        }, 500);
      } else {
        console.error('LoginScreen: Login failed - invalid response');
        setError('Invalid server code');
        clearInputs();
        setIsLoading(false);
      }
    } catch (err: any) {
      console.error('LoginScreen: Login error:', err);
      
      if (err.response?.status === 404) {
        setError('Invalid server code');
      } else if (err.response?.status === 400) {
        setError('Invalid request');
      } else {
        setError('Connection error');
      }
      
      clearInputs();
      setIsLoading(false);
    }
  };

  const clearInputs = () => {
    setDigit1('');
    setDigit2('');
    setTimeout(() => digit1Ref.current?.focus(), 100);
  };

  const handleManualSubmit = () => {
    if (digit1 && digit2) {
      handleLogin();
    }
  };

  return (
    <View className="flex-1 bg-black items-center justify-center px-6">
      {/* Header */}
      <View className="items-center mb-8">
        <View className="w-20 h-20 bg-gold rounded-full items-center justify-center mb-6">
          <Text className="text-4xl">🔐</Text>
        </View>
        
        <Text className="text-2xl font-bold text-gold mb-2">
          Server Login
        </Text>
        
        <Text className="text-base text-gray-400 text-center">
          Enter your 2-digit code
        </Text>
      </View>

      {/* 2-Digit Input */}
      <View className="flex-row items-center justify-center mb-8">
        {/* Digit 1 */}
        <View className="mr-6">
          <TextInput
            ref={digit1Ref}
            value={digit1}
            onChangeText={handleDigit1Change}
            onKeyPress={handleDigit1KeyPress}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            editable={!isLoading}
            className="w-20 h-24 bg-black border-2 border-gold rounded-2xl text-4xl text-gold text-center font-bold"
            style={{
              fontSize: 36,
              lineHeight: 44,
            }}
          />
        </View>

        {/* Separator */}
        <View className="w-3 h-3 bg-gold rounded-full mr-6" />

        {/* Digit 2 */}
        <View>
          <TextInput
            ref={digit2Ref}
            value={digit2}
            onChangeText={handleDigit2Change}
            onKeyPress={handleDigit2KeyPress}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            editable={!isLoading}
            className="w-20 h-24 bg-black border-2 border-gold rounded-2xl text-4xl text-gold text-center font-bold"
            style={{
              fontSize: 36,
              lineHeight: 44,
            }}
          />
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <View className="mb-6 px-4">
          <Text className="text-red-500 text-base text-center font-semibold">
            {error}
          </Text>
        </View>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <View className="mb-6">
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      )}

      {/* Manual Submit Button (if both digits entered but not auto-submitted) */}
      {digit1 && digit2 && !isLoading && (
        <TouchableOpacity
          onPress={handleManualSubmit}
          activeOpacity={0.8}
          className="bg-gold rounded-2xl h-14 items-center justify-center w-full max-w-xs mt-6"
        >
          <Text className="text-black text-lg font-bold">
            Login
          </Text>
        </TouchableOpacity>
      )}

      {/* Clear Button */}
      {(digit1 || digit2) && !isLoading && (
        <TouchableOpacity
          onPress={clearInputs}
          activeOpacity={0.8}
          className="mt-4"
        >
          <Text className="text-gray-500 text-base">
            Clear
          </Text>
        </TouchableOpacity>
      )}

      {/* Back to Registration Check (for debugging) */}
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
        className="absolute bottom-8"
      >
        <Text className="text-gray-600 text-sm">
          ← Back
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default LoginScreen;

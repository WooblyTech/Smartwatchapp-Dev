import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { getAndroidId } from '../utils/deviceUtils';
import ApiService from '../services/api';
import FCMService from '../services/fcmService';
import { useResponsive } from '../utils/responsive';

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

  const r = useResponsive();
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
      let token = fcm_token;
      if (!token) {
        console.log('LoginScreen: FCM token not ready, fetching now...');
        token = await FCMService.getToken().catch(() => '');
        if (token) setFcm_token(token);
      }

      console.log('LoginScreen: Calling API to login with code:', code, 'and FCM token length:', token.length);
      const response = await ApiService.login(androidId, code, token);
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

  const digitBox = {
    width: r.s(64),
    height: r.s(80),
    borderWidth: r.s(2),
    borderRadius: r.s(16),
    fontSize: r.f(34),
    lineHeight: r.f(42),
  } as const;

  return (
    <View
      className="flex-1 bg-black items-center justify-center"
      style={{ paddingHorizontal: r.edge }}
    >
      {/* Header */}
      {/* Texts are given the full container width with textAlign:'center'
          rather than shrink-wrapping — Android was under-measuring them and
          clipping "Server Login" → "Server" and dropping "code". */}
      <View className="items-center w-full" style={{ marginBottom: r.s(20) }}>
        <View
          className="bg-gold items-center justify-center"
          style={{
            width: r.s(72),
            height: r.s(72),
            borderRadius: r.s(72) / 2,
            marginBottom: r.s(14),
          }}
        >
          <Text style={{ fontSize: r.f(32) }} allowFontScaling={false}>🔐</Text>
        </View>

        <Text
          className="font-bold text-gold"
          style={{ fontSize: r.f(20), marginBottom: r.s(6), width: '100%', textAlign: 'center' }}
          allowFontScaling={false}
        >
          Server Login
        </Text>

        <Text
          className="text-gray-400"
          style={{ fontSize: r.f(13), width: '100%', textAlign: 'center' }}
          allowFontScaling={false}
        >
          Enter your 2-digit code
        </Text>
      </View>

      {/* 2-Digit Input */}
      <View className="flex-row items-center justify-center" style={{ marginBottom: r.s(24) }}>
        {/* Digit 1 */}
        <View style={{ marginRight: r.s(20) }}>
          <TextInput
            ref={digit1Ref}
            value={digit1}
            onChangeText={handleDigit1Change}
            onKeyPress={handleDigit1KeyPress}
            keyboardType="number-pad"
            maxLength={1}
            selectTextOnFocus
            editable={!isLoading}
            className="bg-black border-gold text-gold text-center font-bold"
            style={digitBox}
          />
        </View>

        {/* Separator */}
        <View
          className="bg-gold"
          style={{ width: r.s(10), height: r.s(10), borderRadius: r.s(5), marginRight: r.s(20) }}
        />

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
            className="bg-black border-gold text-gold text-center font-bold"
            style={digitBox}
          />
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <View style={{ marginBottom: r.s(16), paddingHorizontal: r.s(12) }}>
          <Text className="text-red-500 text-center font-semibold" style={{ fontSize: r.f(14) }}>
            {error}
          </Text>
        </View>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <View style={{ marginBottom: r.s(16) }}>
          <ActivityIndicator size="large" color="#D4AF37" />
        </View>
      )}

      {/* Manual Submit Button (if both digits entered but not auto-submitted) */}
      {digit1 && digit2 && !isLoading && (
        <TouchableOpacity
          onPress={handleManualSubmit}
          activeOpacity={0.8}
          className="bg-gold items-center justify-center w-full"
          style={{ borderRadius: r.s(16), height: r.s(52), maxWidth: r.s(240), marginTop: r.s(16) }}
        >
          <Text
            className="text-black font-bold"
            style={{ fontSize: r.f(16), width: '100%', textAlign: 'center' }}
            allowFontScaling={false}
          >
            Login
          </Text>
        </TouchableOpacity>
      )}

      {/* Clear Button */}
      {(digit1 || digit2) && !isLoading && (
        <TouchableOpacity
          onPress={clearInputs}
          activeOpacity={0.8}
          hitSlop={{ top: 12, bottom: 12, left: 24, right: 24 }}
          style={{ marginTop: r.s(12), paddingVertical: r.s(6), paddingHorizontal: r.s(16) }}
        >
          <Text
            className="text-gray-300"
            style={{ fontSize: r.f(15), width: r.s(70), textAlign: 'center' }}
            allowFontScaling={false}
          >
            Clear
          </Text>
        </TouchableOpacity>
      )}

      {/* Back to Registration Check — proper pill button with a real touch
          target. It was previously tiny dark-grey text on black, effectively
          invisible and almost untappable on a watch. */}
      <TouchableOpacity
        onPress={() => navigation.goBack()}
        activeOpacity={0.7}
        hitSlop={{ top: 16, bottom: 16, left: 24, right: 24 }}
        className="absolute flex-row items-center justify-center"
        style={{
          bottom: r.s(16),
          minHeight: r.s(44),
          paddingHorizontal: r.s(20),
          paddingVertical: r.s(10),
          borderRadius: r.s(22),
          borderWidth: r.s(1),
          borderColor: '#D4AF37',
          backgroundColor: 'rgba(212,175,55,0.12)',
        }}
      >
        <Text
          className="text-gold font-semibold"
          style={{ fontSize: r.f(15), width: r.s(90), textAlign: 'center' }}
          allowFontScaling={false}
        >
          ← Back
        </Text>
      </TouchableOpacity>
    </View>
  );
};

export default LoginScreen;

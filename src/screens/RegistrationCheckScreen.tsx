import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity, NativeModules, Platform, ScrollView } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAndroidId } from '../utils/deviceUtils';
import ApiService from '../services/api';
import FCMService from '../services/fcmService';
import { useResponsive } from '../utils/responsive';

const { BatteryOptimizationModule } = NativeModules;

const requestBackgroundPermissions = async () => {
  if (Platform.OS !== 'android' || !BatteryOptimizationModule) return;

  // Battery optimization exemption — keeps FCM alive when screen is off
  try {
    await BatteryOptimizationModule.requestIgnoreBatteryOptimizations?.();
  } catch {}

  // "Display over other apps" — lets a service call take over the screen
  // (WhatsApp-call style) even when the app is in the background.
  try {
    const canOverlay = await BatteryOptimizationModule.canDrawOverlays?.();
    if (!canOverlay) {
      await BatteryOptimizationModule.requestOverlayPermission?.();
    }
  } catch {}
};

interface RegistrationCheckScreenProps {
  navigation: any;
}

/**
 * Registration Check Screen
 * First screen - Checks if the smartwatch is registered and if server is already logged in
 * Flow:
 * - If server_code exists in storage → Navigate directly to Dashboard (auto-login)
 * - If registered but no server_code → Navigate to Login (SignIn)
 * - If not registered → Display Android ID for registration
 * Standard mobile app layout
 */
const RegistrationCheckScreen: React.FC<RegistrationCheckScreenProps> = ({ navigation }) => {
  console.log('RegistrationCheckScreen: Component rendered');

  const r = useResponsive();
  const [status, setStatus] = useState<'checking' | 'registered' | 'not_registered' | 'error'>('checking');
  const [message, setMessage] = useState('Checking registration...');
  const [androidId, setAndroidId] = useState<string>('');
  const [fcm_token, setFcm_token] = useState<string>('');

  useEffect(() => {
    console.log('RegistrationCheckScreen: useEffect - starting registration check');
    requestBackgroundPermissions();
    checkRegistration();
  }, []);

  const checkRegistration = async () => {
    try {
      console.log('RegistrationCheckScreen: checkRegistration - started');
      setStatus('checking');
      setMessage('Checking registration...');
      
      // Get device Android ID and FCM token in parallel
      const [deviceId, token] = await Promise.all([
        getAndroidId(),
        FCMService.getToken().catch(error => {
          console.warn('RegistrationCheckScreen: FCM token error:', error);
          return ''; // Return empty string if FCM token fails
        })
      ]);
      
      console.log('RegistrationCheckScreen: Android ID:', deviceId);
      console.log('RegistrationCheckScreen: FCM token length:', token.length);
      setAndroidId(deviceId);
      setFcm_token(token);
      
      // Check if server_code is already stored (persistent login)
      const storedServerCode = await AsyncStorage.getItem('server_code');
      console.log('RegistrationCheckScreen: Stored server_code:', storedServerCode ? 'Found' : 'Not found');
      
      // Small delay for better UX
      await new Promise<void>(resolve => setTimeout(resolve, 800));
      
      // Check registration with API
      console.log('RegistrationCheckScreen: Calling API to check registration');
      const response = await ApiService.checkRegistration(deviceId);
      console.log('RegistrationCheckScreen: API response:', response);
      
      if (response.success && response.smartwatch) {
        // Device is registered
        console.log('RegistrationCheckScreen: Device registered');
        setStatus('registered');
        
        // Check if server is already logged in (has server_code stored)
        if (storedServerCode && response.smartwatch.server_code) {
          // Server is already logged in - go directly to Dashboard
          console.log('RegistrationCheckScreen: Server already logged in, navigating to Dashboard');
          setMessage('Server already logged in! Loading dashboard...');
          
          // Get stored server name
          const storedServerName = await AsyncStorage.getItem('server_name');
          
          setTimeout(() => {
            navigation.replace('Dashboard', { 
              smartwatchData: response.smartwatch,
              serverCode: storedServerCode,
              androidId: deviceId,
              serverName: storedServerName || 'Server'
            });
          }, 1000);
        } else {
          // Server not logged in - go to Login screen
          console.log('RegistrationCheckScreen: Server not logged in, navigating to Login');
          setMessage('Smartwatch registered!');
          
          setTimeout(() => {
            navigation.replace('Login', { 
              androidId: deviceId,
              smartwatchData: response.smartwatch,
              fcm_token: token
            });
          }, 1500);
        }
      } else {
        // Device not registered - show Android ID
        console.log('RegistrationCheckScreen: Device not registered, showing Android ID');
        setStatus('not_registered');
        setMessage('Smartwatch not registered');
      }
      
    } catch (error: any) {
      console.error('RegistrationCheckScreen: Registration check error:', error);
      
      // Check if it's a 404 (not found) error - means not registered
      if (error.response?.status === 404) {
        console.log('RegistrationCheckScreen: 404 error - device not registered');
        setStatus('not_registered');
        setMessage('Smartwatch not registered');
      } else {
        // Other errors
        console.error('RegistrationCheckScreen: API error:', error.message);
        setStatus('error');
        setMessage('Connection error. Please try again.');
      }
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'registered':
        return 'text-green-500';
      case 'not_registered':
      case 'error':
        return 'text-red-500';
      default:
        return 'text-gold';
    }
  };

  const getStatusIcon = () => {
    switch (status) {
      case 'checking':
        return '⌛';
      case 'registered':
        return '✅';
      case 'not_registered':
        return '❌';
      case 'error':
        return '⚠️';
      default:
        return '⌛';
    }
  };

  return (
    // Scrollable: with the Android ID card and contact text visible this screen
    // is taller than the watch panel, so the Retry button was cut off the bottom
    // with no way to reach it.
    <ScrollView
      className="flex-1 bg-black"
      style={{ width: '100%' }}
      contentContainerStyle={{
        flexGrow: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: r.edge,
        paddingVertical: r.s(16),
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* App Logo/Icon */}
      <View
        className="bg-gold items-center justify-center"
        style={{
          width: r.s(88),
          height: r.s(88),
          borderRadius: r.s(88) / 2,
          marginBottom: r.s(20),
        }}
      >
        <Text style={{ fontSize: r.f(34) }} allowFontScaling={false}>{getStatusIcon()}</Text>
      </View>

      {/* App Title — width-constrained so this ROM cannot drop the last glyph */}
      <Text
        className="font-bold text-gold"
        style={{ fontSize: r.f(20), marginBottom: r.s(8), width: '100%', textAlign: 'center' }}
        allowFontScaling={false}
      >
        LUXEGENIE Smartwatch
      </Text>

      <Text
        className="text-gray-400"
        style={{ fontSize: r.f(12), marginBottom: r.s(20), width: '100%', textAlign: 'center' }}
        allowFontScaling={false}
      >
        Restaurant Service Alerts
      </Text>

      {/* Status Message — parent must be full width, otherwise `items-center`
          shrink-wraps it and the child's width:'100%' resolves against a box
          too narrow to fit the text ("Smartwatch not registered" was cut). */}
      <View className="items-center w-full" style={{ marginBottom: r.s(24) }}>
        {status === 'checking' && (
          <ActivityIndicator size="large" color="#D4AF37" style={{ marginBottom: r.s(16) }} />
        )}

        <Text
          className={`font-semibold ${getStatusColor()}`}
          style={{ fontSize: r.f(14), width: '100%', textAlign: 'center' }}
          allowFontScaling={false}
        >
          {message}
        </Text>
      </View>

      {/* Registration Failed - Show Android ID */}
      {(status === 'not_registered' || status === 'error') && androidId && (
        <View className="w-full" style={{ marginBottom: r.s(20) }}>
          {/* Android ID Card */}
          <View
            className="bg-gold/10 border-gold"
            style={{
              borderWidth: r.s(2),
              borderRadius: r.s(20),
              padding: r.s(16),
              marginBottom: r.s(16),
            }}
          >
            <Text
              className="text-gold font-semibold"
              style={{ fontSize: r.f(11), marginBottom: r.s(8), width: '100%', textAlign: 'center' }}
              allowFontScaling={false}
            >
              ANDROID ID
            </Text>
            <Text
              className="text-gold font-mono font-bold"
              style={{ fontSize: r.f(14), width: '100%', textAlign: 'center' }}
              allowFontScaling={false}
              selectable
            >
              {androidId}
            </Text>
          </View>

          {/* Contact Message */}
          <View style={{ paddingHorizontal: r.s(12) }}>
            <Text
              className="text-gray-300"
              style={{ fontSize: r.f(12), lineHeight: r.f(18), width: '100%', textAlign: 'center' }}
              allowFontScaling={false}
            >
              Please contact{'\n'}
              <Text className="text-gold font-bold">Woobly Private Limited</Text>
              {'\n'}for Watch Registration
            </Text>
          </View>
        </View>
      )}

      {/* Error/Not Registered Actions */}
      {(status === 'error' || status === 'not_registered') && (
        <View className="w-full" style={{ marginTop: r.s(8), maxWidth: r.s(240) }}>
          <TouchableOpacity
            className="bg-gold items-center justify-center"
            style={{ borderRadius: r.s(16), height: r.s(52) }}
            onPress={checkRegistration}
            activeOpacity={0.8}
          >
            <Text
              className="text-black font-bold"
              style={{ fontSize: r.f(16), width: '100%', textAlign: 'center' }}
              allowFontScaling={false}
            >
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
};

export default RegistrationCheckScreen;

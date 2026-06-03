import React, { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, TouchableOpacity } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAndroidId } from '../utils/deviceUtils';
import ApiService from '../services/api';
import FCMService from '../services/fcmService';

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
  
  const [status, setStatus] = useState<'checking' | 'registered' | 'not_registered' | 'error'>('checking');
  const [message, setMessage] = useState('Checking registration...');
  const [androidId, setAndroidId] = useState<string>('');
  const [fcm_token, setFcm_token] = useState<string>('');

  useEffect(() => {
    console.log('RegistrationCheckScreen: useEffect - starting registration check');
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
    <View className="flex-1 bg-black items-center justify-center px-6">
      {/* App Logo/Icon */}
      <View className="w-24 h-24 bg-gold rounded-full items-center justify-center mb-8">
        <Text className="text-4xl">{getStatusIcon()}</Text>
      </View>

      {/* App Title */}
      <Text className="text-3xl font-bold text-gold mb-3 text-center">
       LUXEGENIE Smartwatch
      </Text>
      
      <Text className="text-base text-gray-400 mb-10 text-center">
        LUXEGENIE Smartwatch Registration Check
      </Text>

      {/* Status Message */}
      <View className="items-center mb-10">
        {status === 'checking' && (
          <ActivityIndicator size="large" color="#D4AF37" className="mb-6" />
        )}
        
        <Text className={`text-lg font-semibold ${getStatusColor()} text-center px-8`}>
          {message}
        </Text>
      </View>

      {/* Registration Failed - Show Android ID */}
      {(status === 'not_registered' || status === 'error') && androidId && (
        <View className="w-full mb-8">
          {/* Android ID Card */}
          <View className="bg-gold/10 border-2 border-gold rounded-3xl p-6 mb-6">
            <Text className="text-sm text-gold mb-3 text-center font-semibold">
              ANDROID ID
            </Text>
            <Text className="text-lg text-gold font-mono text-center font-bold" selectable>
              {androidId}
            </Text>
          </View>

          {/* Contact Message */}
          <View className="px-4">
            <Text className="text-base text-gray-300 text-center leading-6">
              Please contact{'\n'}
              <Text className="text-gold font-bold">Woobly Private Limited</Text>
              {'\n'}for Watch Registration
            </Text>
          </View>
        </View>
      )}

      {/* Error/Not Registered Actions */}
      {(status === 'error' || status === 'not_registered') && (
        <View className="mt-6 w-full max-w-xs">
          <TouchableOpacity
            className="bg-gold rounded-2xl h-14 items-center justify-center"
            onPress={checkRegistration}
            activeOpacity={0.8}
          >
            <Text className="text-black text-lg font-bold">
              Retry
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default RegistrationCheckScreen;

/**
 * LuxegenieWatch - Restaurant Service Alert System
 * Fire-Boltt Dream Smartwatch App
 *
 * @format
 */

import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RegistrationCheckScreen from './src/screens/RegistrationCheckScreen';
import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import FCMService from './src/services/fcmService';
import AppInitializationService from './src/services/appInitializationService';

const Stack = createNativeStackNavigator();

/**
 * Main App Component
 * Navigation Flow:
 * 1. RegistrationCheck - Check if device is registered
 *    - If registered → Login (SignIn)
 *    - If not registered → Show Android ID
 * 2. Login - Enter server code to login
 *    - On success → Dashboard (Notifications)
 * 3. Dashboard - Show notifications
 *    - On logout → Exit app (success) or RegistrationCheck (failure)
 */
function App() {
  console.log('🚀 App: Component rendering');

  // Initialize app on startup - handle pending notifications
  useEffect(() => {
    AppInitializationService.initializeApp().catch(error => {
      console.error('🚀 App: Error during app initialization:', error);
    });
  }, []);

  useEffect(() => {
    const unsubscribe = FCMService.onNotificationReceived((notification) => {
      console.log('🚀 App: Notification observed at app root:', notification?.data?.notification_id || 'no-id');
    });

    return () => {
      unsubscribe();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer
        onReady={() => console.log('🚀 App: Navigation ready')}
        onStateChange={() => console.log('🚀 App: Navigation state changed')}
      >
        <StatusBar 
          barStyle="light-content"
          backgroundColor="#000000"
        />
        <Stack.Navigator
          initialRouteName="RegistrationCheck"
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: '#000000' },
            gestureEnabled: false, // Disable swipe back gesture
          }}
        >
          <Stack.Screen 
            name="RegistrationCheck" 
            component={RegistrationCheckScreen}
            options={{ gestureEnabled: false }}
          />
          <Stack.Screen 
            name="Login" 
            component={LoginScreen}
            options={{ gestureEnabled: false }}
          />
          <Stack.Screen 
            name="Dashboard" 
            component={DashboardScreen}
            options={{ gestureEnabled: false }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default App;

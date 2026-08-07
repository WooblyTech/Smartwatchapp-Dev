/**
 * LuxegenieWatch - Restaurant Service Alert System
 * Fire-Boltt Dream Smartwatch App
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { StatusBar, View, LayoutChangeEvent } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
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

  // The root view fills the real panel, but react-navigation sizes its screen
  // container from the reported `window` metric — which on this watch is
  // smaller than the panel, leaving ~12% of the width unpainted on the right.
  // Measuring the root's ACTUAL laid-out size and forcing it down the tree is
  // density- and metric-independent, so it is correct on any watch.
  const [rootSize, setRootSize] = useState<{ width: number; height: number } | null>(null);
  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setRootSize(prev =>
      prev && Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
        ? prev
        : { width, height }
    );
  };

  // NOTE: this watch's ROM was scaling the app surface to ~88% and pinning it
  // top-left (window 427x513 vs screen 376x453 — the same 0.88 ratio on both
  // axes). That is fixed in AndroidManifest (resizeableActivity + max_aspect),
  // not here; the root simply fills whatever surface it is given.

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
    // Root full-flex, black container so the app owns the entire watch screen —
    // edge to edge, top to bottom — with no white gaps behind the UI. Mirrors
    // the WatchShell (WS) app's root wrapper.
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: '#000000' }}>
    <View style={{ flex: 1, width: '100%', backgroundColor: '#000000' }} onLayout={onRootLayout}>
    <SafeAreaProvider
      style={
        rootSize
          ? { width: rootSize.width, height: rootSize.height, backgroundColor: '#000000' }
          : { flex: 1, width: '100%', backgroundColor: '#000000' }
      }
    >
      <NavigationContainer
        onReady={() => console.log('🚀 App: Navigation ready')}
        onStateChange={() => console.log('🚀 App: Navigation state changed')}
      >
        {/* Hidden so the app uses the FULL screen height — a visible status bar
            reserves a strip at the top and the UI would not fill the watch. */}
        <StatusBar hidden />
        <Stack.Navigator
          initialRouteName="RegistrationCheck"
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            // Pin screen content to the root's MEASURED size. Without this,
            // react-navigation sizes it from the stale `window` metric and the
            // right edge stays unpainted.
            contentStyle: rootSize
              ? { backgroundColor: '#000000', width: rootSize.width, height: rootSize.height }
              : { backgroundColor: '#000000', flex: 1, width: '100%' },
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
    </View>
    </GestureHandlerRootView>
  );
}

export default App;

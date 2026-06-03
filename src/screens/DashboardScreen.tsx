import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, ActivityIndicator, BackHandler, Animated } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAndroidId } from '../utils/deviceUtils';
import ApiService from '../services/api';
import FCMService from '../services/fcmService';
import AppInitializationService from '../services/appInitializationService';
import NotificationAlerts from '../services/notificationAlerts';
import ScreenWake from '../services/screenWake';
import Swipeable from 'react-native-gesture-handler/Swipeable';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import LogoutIcon from '../assets/icons/LogoutIcon';

interface DashboardScreenProps {
  navigation: any;
  route: any;
}

interface Notification {
  id: string;
  title?: string;
  body?: string;
  message: string;
  table: any;
  time: string;
  type: 'urgent' | 'normal' | 'info';
  timestamp: number;
  // Additional data from FCM payload
  data?: {
    [key: string]: string | undefined;
    table_number?: string;
    table_id?: string;
    call_type?: string;
    restaurant_name?: string;
    restaurant_id?: string;
    waiter_name?: string;
    priority?: string;
    notification_id?: string;
  };
  from?: string; // FCM sender info
}

/**
 * Dashboard Screen - Notifications Screen
 * Shows service call notifications
 * Flow: On logout → Exit app (success) or RegistrationCheck (failure)
 * Standard mobile app layout
 */
const DashboardScreen: React.FC<DashboardScreenProps> = ({ navigation, route }) => {
  console.log('DashboardScreen: Component rendered');
  console.log('DashboardScreen: Route params:', route.params);
  
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationTimers, setNotificationTimers] = useState<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const [flashNotification, setFlashNotification] = useState<Notification | null>(null);
  const [flashNotificationTimer, setFlashNotificationTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [serverName, setServerName] = useState<string>('Server');
  const processedNotificationIdsRef = useRef<Set<string>>(new Set());

  // Helper function to format relative time
  const getRelativeTime = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (minutes < 1) return 'Just now';
    if (minutes === 1) return '1 min ago';
    if (minutes < 60) return `${minutes} min ago`;
    
    const hours = Math.floor(minutes / 60);
    if (hours === 1) return '1 hour ago';
    if (hours < 24) return `${hours} hours ago`;
    
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  };

  // Load server name from route params or AsyncStorage
  useEffect(() => {
    loadServerName();
  }, []);

  const loadServerName = async () => {
    try {
      const routeServerName = route.params?.serverName;
      if (routeServerName) {
        console.log('DashboardScreen: Using server name from route params:', routeServerName);
        setServerName(routeServerName);
      } else {
        const storedServerName = await AsyncStorage.getItem('server_name');
        if (storedServerName) {
          console.log('DashboardScreen: Using server name from AsyncStorage:', storedServerName);
          setServerName(storedServerName);
        }
      }
    } catch (error) {
      console.error('DashboardScreen: Error loading server name:', error);
    }
  };

  // Update notification times every minute
  useEffect(() => {
    const interval = setInterval(() => {
      setNotifications(prev => 
        prev.map(notif => ({
          ...notif,
          time: getRelativeTime(notif.timestamp)
        }))
      );
    }, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  // Initialize FCM and subscribe to topics
  useEffect(() => {
    initializeFCM();
    
    // Listen for pending notifications that arrived while app was closed
    const unsubscribePending = AppInitializationService.onPendingNotification((notification) => {
      console.log('DashboardScreen: Pending notification from app startup:', notification);
      handleNewNotification(notification);
    });
    
    // Listen for incoming notifications
    const unsubscribeReceived = FCMService.onNotificationReceived((notification) => {
      console.log('DashboardScreen: New notification received:', notification);
      handleNewNotification(notification);
    });

    const unsubscribeTapped = FCMService.onNotificationTapped((notification) => {
      console.log('DashboardScreen: Notification tapped:', notification);
      handleNotificationTap(notification);
    });

    // Cleanup on unmount
    return () => {
      unsubscribePending();
      unsubscribeReceived();
      unsubscribeTapped();
      // Clear all notification timers
      notificationTimers.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  const initializeFCM = async () => {
    try {
      console.log('DashboardScreen: Initializing FCM');
      
      // Get FCM token
      const fcm_token = await FCMService.getToken();
      console.log('DashboardScreen: FCM Token obtained');
      
      // Get device ID and smartwatch data
      const deviceId = await getAndroidId();
      const smartwatchData = route.params?.smartwatchData;
      
      console.log('DashboardScreen: Device ID:', deviceId);
      console.log('DashboardScreen: Smartwatch data:', smartwatchData);
      
      // FCM token is already sent during login, no separate backend call needed
      console.log('DashboardScreen: FCM token sent during login - proceeding with client-side subscriptions');
      
      // Subscribe to topics on client-side (fallback and immediate subscription)
      await FCMService.subscribeToTopic('hello');
      console.log('DashboardScreen: Subscribed to "hello" topic for testing');
      
      // Subscribe to device-specific notifications
      await FCMService.subscribeToDevice(deviceId);
      console.log('DashboardScreen: Subscribed to device-specific notifications');
      
      // Subscribe to restaurant-wide notifications
      if (smartwatchData?.restaurant_id) {
        await FCMService.subscribeToRestaurant(smartwatchData.restaurant_id);
        console.log('DashboardScreen: Subscribed to restaurant-wide notifications');
      } else {
        console.warn('DashboardScreen: No restaurant_id available for subscription');
      }
      
      // Get current topics for verification
      const topics = FCMService.getSubscribedTopics();
      console.log('DashboardScreen: Subscribed to topics:', topics);

      // Recover notification payload captured while app was closed.
      const pendingNotification = await FCMService.consumePendingNotification();
      if (pendingNotification) {
        console.log('DashboardScreen: Processing pending startup notification:', pendingNotification);
        handleNewNotification(pendingNotification);
      }
      
      // Load some initial notifications for testing
     
     
     // loadDummyNotifications();
      
    } catch (error) {
      console.error('DashboardScreen: Error initializing FCM:', error);
    }
  };

  const loadDummyNotifications = () => {
    const now = Date.now();
    const notifications = [
      {
        id: '1',
        title: 'System Status',
        body: 'FCM Integration Active',
        message: 'FCM Integration Active',
        table: 'System',
        time: 'Just now',
        type: 'info' as const,
        timestamp: now,
        data: {
          call_type: 'info',
          restaurant_name: ' Restaurant',
          priority: 'normal'
        },
        from: 'system'
      },
      {
        id: '2',
        title: 'Service Call',
        body: 'Customer needs assistance at Table T09',
        message: 'Service Requested Table T09',
        table: 'T09',
        time: '5 min ago',
        type: 'urgent' as const,
        timestamp: now - (5 * 60 * 1000), // 5 minutes ago
        data: {
          table_number: 'T09',
          table_id: '9',
          call_type: 'service',
          restaurant_name: ' Restaurant',
          waiter_name: 'John Doe',
          priority: 'high'
        },
        from: 'restaurant-123'
      },
    ];
    
    setNotifications(notifications);
    
    // Set timers for auto-removal (5 minutes from now)
    notifications.forEach(notification => {
      const timeUntilRemoval = (5 * 60 * 1000) - (now - notification.timestamp);
      if (timeUntilRemoval > 0) {
        scheduleNotificationRemoval(notification.id, timeUntilRemoval);
      }
    });
  };

  const scheduleNotificationRemoval = (notificationId: string, delay: number) => {
    const timer = setTimeout(() => {
      console.log('DashboardScreen: Auto-removing notification:', notificationId);
      removeNotification(notificationId);
    }, delay);
    
    setNotificationTimers(prev => {
      const newTimers = new Map(prev);
      // Clear existing timer if any
      const existingTimer = newTimers.get(notificationId);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      newTimers.set(notificationId, timer);
      return newTimers;
    });
  };

  const removeNotification = (notificationId: string) => {
    setNotifications(prev => prev.filter(notif => notif.id !== notificationId));
    setNotificationTimers(prev => {
      const newTimers = new Map(prev);
      const timer = newTimers.get(notificationId);
      if (timer) {
        clearTimeout(timer);
        newTimers.delete(notificationId);
      }
      return newTimers;
    });
  };

  const handleNewNotification = (notification: any) => {
    console.log('DashboardScreen: Processing new notification:', notification);
    
    const now = Date.now();
    
    const notificationId =
      notification.data?.notification_id ||
      notification.data?.['google.message_id'] ||
      notification.notification_id ||
      notification['google.message_id'] ||
      `${notification.title || 'notification'}-${now}`;

    if (processedNotificationIdsRef.current.has(notificationId)) {
      console.log('DashboardScreen: Skipping duplicate notification:', notificationId);
      return;
    }
    processedNotificationIdsRef.current.add(notificationId);

    // Determine notification type based on call_type or priority
    let type: 'urgent' | 'normal' | 'info' = 'normal';
    if (notification.data?.call_type === 'urgent' || notification.data?.priority === 'high') {
      type = 'urgent';
    } else if (notification.data?.call_type === 'bill' || notification.data?.call_type === 'payment') {
      type = 'normal';
    } else if (notification.data?.call_type === 'info' || notification.title?.toLowerCase().includes('info')) {
      type = 'info';
    }
    
    // CRITICAL: Trigger vibration and screen wake based on notification type
    // This ensures notifications are noticed even when screen is off
    if (type === 'urgent') {
      console.log('DashboardScreen: Triggering URGENT alerts - vibration + screen wake');
      NotificationAlerts.vibrateUrgent();
      ScreenWake.wakeForUrgent(); // Wake screen for 60 seconds
    } else if (type === 'normal') {
      console.log('DashboardScreen: Triggering NORMAL alerts - vibration + screen wake');
      NotificationAlerts.vibrateNormal();
      ScreenWake.wakeForNormal(); // Wake screen for 30 seconds
    } else {
      console.log('DashboardScreen: Triggering INFO alerts - subtle vibration');
      NotificationAlerts.vibrateInfo();
      ScreenWake.wakeForInfo(); // Wake screen for 15 seconds
    }
    
    // Create new notification object
    const newNotif: Notification = {
      id: notificationId,
      title: notification.title,
      body: notification.body,
      message: notification.title || notification.body || 'New notification',
      table: notification.data?.table_number || notification.data?.table_id || 'N/A',
      time: 'Just now',
      type: type,
      timestamp: now,
      data: notification.data || {},
      from: notification.from,
    };
    
    console.log('DashboardScreen: Showing flash notification:', newNotif);
    
    // Show flash notification for 15 seconds
    setFlashNotification(newNotif);
    
    // After 5 seconds, hide flash and add to dashboard list
    const timer = setTimeout(() => {
      console.log('DashboardScreen: Moving notification to dashboard list');
      setFlashNotification(null);
      setFlashNotificationTimer(null);
      
      // Add to dashboard notifications list
      setNotifications(prev => {
        const updated = [newNotif, ...prev].sort((a, b) => b.timestamp - a.timestamp);
        return updated;
      });
      
      // Schedule automatic removal after 20 minutes
      scheduleNotificationRemoval(newNotif.id, 10 * 60 * 1000); // 10 minutes
    }, 5000); // 15 seconds flash display
    
    // Store timer so it can be cleared if notification is tapped
    setFlashNotificationTimer(timer);
    
    // Optional: Log for urgent notifications
    if (newNotif.type === 'urgent') {
      console.log('DashboardScreen: Urgent notification received');
    }
  };

  const handleNotificationTap = (notification: any) => {
    console.log('DashboardScreen: Notification tapped:', notification);
    // TODO: Navigate to notification detail screen or show actions
  };

  const handleFlashNotificationTap = () => {
    if (!flashNotification) return;
    
    console.log('DashboardScreen: Flash notification tapped - moving to dashboard immediately');
    
    // Clear the auto-move timer
    if (flashNotificationTimer) {
      clearTimeout(flashNotificationTimer);
      setFlashNotificationTimer(null);
    }
    
    // Add to dashboard notifications list
    setNotifications(prev => {
      const updated = [flashNotification, ...prev].sort((a, b) => b.timestamp - a.timestamp);
      return updated;
    });
    
    // Schedule automatic removal after 20 minutes
    scheduleNotificationRemoval(flashNotification.id, 10 * 60 * 1000); // 10 minutes
    
    // Clear flash notification
    setFlashNotification(null);
  };

  const handleLogout = () => {
    console.log('DashboardScreen: Logout button pressed');
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          onPress: async () => {
            await performLogout();
          },
        },
      ],
      { cancelable: true }
    );
  };

  const performLogout = async () => {
    setIsLoggingOut(true);
    console.log('DashboardScreen: Performing logout');

    try {
      // Get Android ID
      const deviceId = await getAndroidId();
      console.log('DashboardScreen: Android ID for logout:', deviceId);

      // Call logout API
      console.log('DashboardScreen: Calling API to logout');
      const response = await ApiService.logout(deviceId);
      console.log('DashboardScreen: Logout API response:', response);

      if (response.success) {
        console.log('DashboardScreen: Logout successful - closing app');
        
        // Clear FCM topic subscriptions
        await FCMService.clearAllTopics();
        
        // Close/Exit the app
        BackHandler.exitApp();
      } else {
        console.log('DashboardScreen: Logout failed - navigating to RegistrationCheck');
        setIsLoggingOut(false);
        
        // On failure, navigate to RegistrationCheck screen
        navigation.replace('RegistrationCheck');
      }
      
    } catch (err) {
      console.error('DashboardScreen: Logout error:', err);
      setIsLoggingOut(false);
      
      // On error, navigate back to registration check
      Alert.alert(
        'Logout Error', 
        'Failed to logout properly. Returning to registration.',
        [
          {
            text: 'OK',
            onPress: () => navigation.replace('RegistrationCheck'),
          },
        ]
      );
    }
  };

  const handleNotificationPress = (notification: Notification) => {
    console.log('DashboardScreen: Notification card pressed:', notification.id);
    
    // Build detailed info string
    let details = '';
    
    if (notification.title) details += `Title: ${notification.title}\n`;
    if (notification.body) details += `Message: ${notification.body}\n`;
    if (notification.table && notification.table !== 'N/A') details += `Table: ${notification.table}\n`;
    if (notification.time) details += `Time: ${notification.time}`;
    
    Alert.alert('Notification Details', details.trim(), [{ text: 'Close' }]);
  };

  const getNotificationBorderColor = (type: string) => {
    switch (type) {
      case 'urgent':
        return 'border-red-500';
      case 'normal':
        return 'border-gold';
      case 'info':
        return 'border-gray-500';
      default:
        return 'border-gold';
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'urgent':
        return '🚨';
      case 'normal':
        return '🔔';
      case 'info':
        return 'ℹ️';
      default:
        return '🔔';
    }
  };

  const handleSwipeDelete = (notificationId: string) => {
    console.log('DashboardScreen: Notification swiped to delete:', notificationId);
    removeNotification(notificationId);
  };

  const renderRightActions = (notificationId: string, progress: Animated.AnimatedInterpolation<number>, dragX: Animated.AnimatedInterpolation<number>) => {
    const scale = dragX.interpolate({
      inputRange: [-100, 0],
      outputRange: [1, 0],
      extrapolate: 'clamp',
    });

    return (
      <View className="justify-center items-end">
        <Animated.View
          className="bg-red-500 justify-center items-center px-6 rounded-2xl my-2"
          style={{ transform: [{ scale }] }}
        >
          <Text className="text-white text-lg font-bold">🗑️ Delete</Text>
        </Animated.View>
      </View>
    );
  };

  return (
    <GestureHandlerRootView className="flex-1">
    <View className="flex-1 bg-black">
      {/* Header with Logout */}
      <View className="bg-black border-b border-gold px-4 py-3 flex-row items-center justify-between">
        <View>
          <Text className="text-gold text-lg font-bold">
            {serverName}
          </Text>
          <Text className="text-gray-400 text-sm">
            {notifications.length} Active Notification{notifications.length !== 1 ? 's' : ''}
          </Text>
        </View>
        
        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          disabled={isLoggingOut}
          className="bg-gold rounded-xl px-3 py-2 flex-row items-center justify-center"
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color="#000000" />
          ) : (
            <LogoutIcon color="#000000" size={20} />
          )}
        </TouchableOpacity>
      </View>

      {/* Flash Notification Card - Tap to move to dashboard */}
      {flashNotification && (
        <View className="absolute top-20 left-4 right-4 z-50">
          <TouchableOpacity 
            onPress={handleFlashNotificationTap}
            activeOpacity={0.9}
          >
            <View className="bg-black border-4 border-gold rounded-3xl p-6 items-center justify-center shadow-2xl">
              {/* Notification Title */}
              <Text className="text-gold text-2xl font-bold mb-4 text-center" numberOfLines={2} ellipsizeMode="tail">
                {flashNotification.title || flashNotification.message}
              </Text>
              
              {/* Table Number */}
              <Text 
                className="text-white text-4xl font-bold" 
                numberOfLines={1} 
                ellipsizeMode="tail"
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                Table {flashNotification.table}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Notifications List */}
      <ScrollView 
        className="flex-1 px-4 py-4"
        showsVerticalScrollIndicator={false}
      >
        {notifications.map((notification) => (
          <Swipeable
            key={notification.id}
            renderRightActions={(progress, dragX) => renderRightActions(notification.id, progress, dragX)}
            onSwipeableOpen={() => handleSwipeDelete(notification.id)}
            overshootRight={false}
            rightThreshold={40}
          >
          <TouchableOpacity
            onPress={() => handleNotificationPress(notification)}
            activeOpacity={0.7}
            className={`bg-black border-2 ${getNotificationBorderColor(notification.type)} rounded-2xl p-4 mb-4`}
          >
            {/* Notification Header */}
            <View className="flex-row items-center justify-between mb-3">
              <View className="flex-row items-center flex-1">
                <Text className="text-xl mr-3">{getNotificationIcon(notification.type)}</Text>
                <View className="flex-1">
                  {notification.title && (
                    <Text className="text-white text-base font-semibold">
                      {notification.title}
                    </Text>
                  )}
                  {notification.body && (
                    <Text className="text-gray-300 text-sm mt-1">
                      {notification.body}
                    </Text>
                  )}
                  {!notification.title && !notification.body && (
                    <Text className="text-white text-base font-semibold">
                      {notification.message}
                    </Text>
                  )}
                </View>
              </View>
              {notification.table !== 'N/A' && notification.table !== 'System' && (
                <View className="bg-gold rounded-lg px-3 py-1">
                  <Text className="text-black text-sm font-bold">{notification.table}</Text>
                </View>
              )}
            </View>

           

            {/* Time and Source */}
            <View className="flex-row items-center justify-between">
              <Text className="text-gray-500 text-sm">🕐 {notification.time}</Text>
            </View>
          </TouchableOpacity>
          </Swipeable>
        ))}

        {/* Empty State (if no notifications) */}
        {notifications.length === 0 && (
          <View className="flex-1 items-center justify-center py-16">
            <Text className="text-6xl mb-4">✓</Text>
            <Text className="text-gray-400 text-lg text-center">
              No pending notifications
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
    </GestureHandlerRootView>
  );
};

export default DashboardScreen;

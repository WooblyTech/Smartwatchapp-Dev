import React, { useState, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, ActivityIndicator, BackHandler, Animated, AppState } from 'react-native';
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
import { useResponsive } from '../utils/responsive';

const NOTIFICATIONS_STORAGE_KEY = 'active_notifications';
const MAX_NOTIFICATION_MS = 10 * 60 * 1000; // notifications live at most 10 minutes

// Backstop poll intervals. FCM push is the primary path, so polling only needs
// to be frequent when something is actually in flight.
const POLL_ACTIVE_MS = 60 * 1000;      // calls on screen — stay in sync
const POLL_IDLE_MS = 5 * 60 * 1000;    // nothing pending — save battery
const POLL_RECOVER_MS = 20 * 1000;     // offline — retry sooner to recover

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

  const r = useResponsive();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationTimers, setNotificationTimers] = useState<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const [flashNotification, setFlashNotification] = useState<Notification | null>(null);
  const [flashNotificationTimer, setFlashNotificationTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [serverName, setServerName] = useState<string>('Server');
  // Connection health: a server must be able to tell "nothing pending" apart
  // from "the connection is dead", otherwise a silent watch looks identical to
  // a working one and calls get missed.
  const [isOffline, setIsOffline] = useState(false);
  const processedNotificationIdsRef = useRef<Set<string>>(new Set());
  const notificationsRef = useRef<Notification[]>([]);
  // Mirrored into refs so the polling loop reads current values without being
  // torn down and rebuilt on every state change.
  const isOfflineRef = useRef(false);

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

  // Persist the notification list whenever it changes so it survives app restarts.
  useEffect(() => {
    notificationsRef.current = notifications;
    AsyncStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications)).catch(() => {});
  }, [notifications]);

  useEffect(() => {
    isOfflineRef.current = isOffline;
  }, [isOffline]);

  // Restore saved notifications on mount, dropping any past the 10-min window.
  const restorePersistedNotifications = async () => {
    try {
      const raw = await AsyncStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
      if (!raw) return;
      const saved: Notification[] = JSON.parse(raw);
      const now = Date.now();
      const valid = saved.filter(n => now - n.timestamp < MAX_NOTIFICATION_MS);
      valid.forEach(n => {
        processedNotificationIdsRef.current.add(n.id);
        scheduleNotificationRemoval(n.id, MAX_NOTIFICATION_MS - (now - n.timestamp));
      });
      if (valid.length) {
        setNotifications(prev => {
          const merged = [...valid];
          prev.forEach(p => { if (!merged.some(m => m.id === p.id)) merged.push(p); });
          return merged.sort((a, b) => b.timestamp - a.timestamp);
        });
      }
    } catch (error) {
      console.error('DashboardScreen: Error restoring persisted notifications:', error);
    }
  };

  // Drain notifications that arrived natively while the app was closed/backgrounded.
  const drainPendingNotifications = async (silent: boolean) => {
    try {
      const pending = await FCMService.consumePendingNotifications();
      pending.forEach(n => handleNewNotification(n, { silent }));
    } catch (error) {
      console.error('DashboardScreen: Error draining pending notifications:', error);
    }
  };

  // Fetch the authoritative active-notifications list from the backend. This is
  // the source of truth: it guarantees the dashboard is accurate even if an FCM
  // push was never captured (app killed / OEM throttling / notification-payload
  // shown by the system). Runs silently — these items already alerted on arrival.
  const fetchActiveNotifications = async () => {
    try {
      const deviceId = route.params?.androidId || (await getAndroidId());
      if (!deviceId) return;

      const res = await ApiService.getActiveNotifications(deviceId);
      if (!res?.success || !Array.isArray(res.notifications)) {
        setIsOffline(true);
        return;
      }
      setIsOffline(false);

      res.notifications.forEach((item: any) => {
        handleNewNotification(
          {
            title: item.title,
            body: item.body,
            from: 'server',
            timestamp: item.timestamp,
            data: {
              ...(item.data || {}),
              notification_id: String(item.id),
              call_type: item.call_type,
              priority: item.priority,
              table_number: item.table_number,
            },
          },
          { silent: true }
        );
      });
    } catch (error) {
      console.error('DashboardScreen: Error fetching active notifications:', error);
      setIsOffline(true);
    }
  };

  // Re-check native queue + backend every time the app returns to the foreground,
  // plus a periodic refresh while open so the list stays authoritative.
  useEffect(() => {
    restorePersistedNotifications();
    drainPendingNotifications(true);
    fetchActiveNotifications();

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        console.log('DashboardScreen: App foregrounded — syncing notifications');
        drainPendingNotifications(false);
        fetchActiveNotifications();
      }
    });

    // Adaptive polling. FCM is the primary delivery path — this poll is only a
    // backstop, so it runs often while calls are in flight (or while offline,
    // to recover quickly) and backs off when idle to save battery.
    let timer: ReturnType<typeof setTimeout>;
    const scheduleNext = () => {
      const busy = notificationsRef.current.length > 0;
      const delay = isOfflineRef.current
        ? POLL_RECOVER_MS
        : busy
        ? POLL_ACTIVE_MS
        : POLL_IDLE_MS;
      timer = setTimeout(async () => {
        await fetchActiveNotifications();
        scheduleNext();
      }, delay);
    };
    scheduleNext();

    return () => {
      sub.remove();
      clearTimeout(timer);
    };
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

      // Recover ALL notification payloads captured while the app was closed.
      await drainPendingNotifications(false);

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
    
    // Set 10-min removal timers for dummy notifications
    notifications.forEach(notification => {
      const timeUntilRemoval = MAX_NOTIFICATION_MS - (now - notification.timestamp);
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
    // Also dismiss the flash card if it's showing this notification.
    setFlashNotification(prev => (prev?.id === notificationId ? null : prev));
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

  const handleNewNotification = (notification: any, options?: { silent?: boolean }) => {
    console.log('DashboardScreen: Processing new notification:', notification);

    const now = Date.now();
    // Preserve the original arrival time if the payload carried one (so the
    // 10-min expiry is measured from when it actually arrived, not when drained).
    const arrivedAt = Number(
      notification.data?.sent_at || notification.data?.timestamp || notification.timestamp
    ) || now;

    // Tapping a system-rendered tray notification launches the app with only
    // the FCM *data* payload — `title`/`body` live in the notification block and
    // are not included. Rendering that produced a blank "New notification" card
    // alongside the real one. Such a payload carries nothing displayable, and
    // the REST sync supplies the genuine notification, so drop it here.
    const hasDisplayableContent = Boolean(notification.title || notification.body);
    if (!hasDisplayableContent) {
      console.log('DashboardScreen: Ignoring payload with no title/body (tray tap)');
      return;
    }

    const notificationId =
      notification.data?.notification_id ||
      notification.data?.['google.message_id'] ||
      notification.notification_id ||
      notification['google.message_id'] ||
      `${notification.title || 'notification'}-${arrivedAt}`;

    if (processedNotificationIdsRef.current.has(notificationId)) {
      console.log('DashboardScreen: Skipping duplicate notification:', notificationId);
      return;
    }

    // Drop notifications that are already older than the 10-minute window.
    const age = now - arrivedAt;
    if (age >= MAX_NOTIFICATION_MS) {
      console.log('DashboardScreen: Skipping expired notification:', notificationId);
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

    // Trigger vibration and screen wake — but not for old items replayed on resume.
    if (!options?.silent) {
      if (type === 'urgent') {
        NotificationAlerts.vibrateUrgent();
        ScreenWake.wakeForUrgent();
      } else if (type === 'normal') {
        NotificationAlerts.vibrateNormal();
        ScreenWake.wakeForNormal();
      } else {
        NotificationAlerts.vibrateInfo();
        ScreenWake.wakeForInfo();
      }
    }

    // Create new notification object
    const newNotif: Notification = {
      id: notificationId,
      title: notification.title,
      body: notification.body,
      message: notification.title || notification.body || 'New notification',
      table: notification.data?.table_number || notification.data?.table_id || 'N/A',
      time: getRelativeTime(arrivedAt),
      type: type,
      timestamp: arrivedAt,
      data: notification.data || {},
      from: notification.from,
    };

    // ALWAYS add to the persistent list immediately so it is never lost.
    setNotifications(prev => {
      if (prev.some(n => n.id === notificationId)) return prev;
      return [newNotif, ...prev].sort((a, b) => b.timestamp - a.timestamp);
    });

    // Schedule removal at the 10-minute mark (measured from arrival time).
    scheduleNotificationRemoval(notificationId, MAX_NOTIFICATION_MS - age);

    // Show the flash takeover card for fresh notifications only.
    if (!options?.silent) {
      setFlashNotification(newNotif);
    }
  };

  const handleNotificationTap = (notification: any) => {
    console.log('DashboardScreen: Notification tapped:', notification);
    // TODO: Navigate to notification detail screen or show actions
  };

  const handleFlashNotificationTap = () => {
    if (!flashNotification) return;
    // The notification is already in the persistent list — tapping just
    // dismisses the full-screen takeover card.
    console.log('DashboardScreen: Flash notification dismissed');
    setFlashNotification(null);
    setFlashNotificationTimer(null);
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

    // View-only. Tapping must never remove the call — it stays for the full
    // 10 minutes so a server can re-read it.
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

    // Delete is a real button: the notification is only removed when this is
    // actually tapped. Previously the swipe itself deleted it (via
    // onSwipeableOpen), so the card vanished before you could press anything.
    return (
      <View className="justify-center items-end">
        <TouchableOpacity
          onPress={() => handleSwipeDelete(notificationId)}
          activeOpacity={0.7}
        >
          <Animated.View
            className="bg-red-500 justify-center items-center"
            style={{
              transform: [{ scale }],
              paddingHorizontal: r.s(20),
              paddingVertical: r.s(12),
              borderRadius: r.s(16),
              marginVertical: r.s(8),
            }}
          >
            <Text
              className="text-white font-bold"
              style={{ fontSize: r.f(15), width: r.s(90), textAlign: 'center' }}
              allowFontScaling={false}
            >
              🗑️ Delete
            </Text>
          </Animated.View>
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <GestureHandlerRootView className="flex-1 w-full">
    <View className="flex-1 bg-black w-full">
      {/* Header with Logout */}
      <View
        className="bg-black border-b border-gold flex-row items-center justify-between w-full"
        style={{ paddingHorizontal: r.edge, paddingTop: r.s(10), paddingBottom: r.s(10) }}
      >
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text className="text-gold font-bold" style={{ fontSize: r.f(15) }} numberOfLines={1}>
            {serverName}
          </Text>
          <Text className="text-gray-400" style={{ fontSize: r.f(12) }} allowFontScaling={false}>
            {notifications.length} Active Notification{notifications.length !== 1 ? 's' : ''}
          </Text>
        </View>

        <TouchableOpacity
          onPress={handleLogout}
          activeOpacity={0.8}
          disabled={isLoggingOut}
          className="bg-gold flex-row items-center justify-center"
          style={{ borderRadius: r.s(12), paddingHorizontal: r.s(12), paddingVertical: r.s(8), marginLeft: r.s(8) }}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color="#000000" />
          ) : (
            <LogoutIcon color="#000000" size={r.s(20)} />
          )}
        </TouchableOpacity>
      </View>

      {/* Flash Notification Card - Tap to move to dashboard */}
      {flashNotification && (
        <View
          className="absolute z-50"
          style={{ top: r.hp(22), left: r.edge, right: r.edge }}
        >
          <TouchableOpacity onPress={handleFlashNotificationTap} activeOpacity={0.9}>
            <View
              className="bg-black border-gold items-center justify-center shadow-2xl"
              style={{ borderWidth: r.s(4), borderRadius: r.s(24), padding: r.s(20) }}
            >
              {/* Notification Title */}
              <Text
                className="text-gold font-bold"
                style={{ fontSize: r.f(18), marginBottom: r.s(12), width: '100%', textAlign: 'center' }}
                numberOfLines={3}
                allowFontScaling={false}
              >
                {flashNotification.title || flashNotification.message}
              </Text>

              {/* Table Number */}
              <Text
                className="text-white font-bold"
                style={{ fontSize: r.f(30), width: '100%', textAlign: 'center' }}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
                allowFontScaling={false}
              >
                Table {flashNotification.table}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      )}

      {/* Connection warning — without this a dead connection looks exactly like
          "no pending calls", and a server would never know they are missing work. */}
      {isOffline && (
        <View
          className="flex-row items-center justify-center"
          style={{
            backgroundColor: '#7f1d1d',
            paddingVertical: r.s(6),
            paddingHorizontal: r.edge,
            width: '100%',
          }}
        >
          <Text
            className="text-white font-semibold"
            style={{ fontSize: r.f(11), width: '100%', textAlign: 'center' }}
            allowFontScaling={false}
          >
            ⚠ No connection — calls may be missed
          </Text>
        </View>
      )}

      {/* Notifications List */}
      <ScrollView
        className="flex-1"
        style={{ paddingHorizontal: r.edge }}
        contentContainerStyle={{ paddingVertical: r.s(12) }}
        showsVerticalScrollIndicator={false}
      >
        {/* Hide the row whose flash card is currently up so the same
            notification isn't visible twice at once. */}
        {notifications.filter(n => n.id !== flashNotification?.id).map((notification) => (
          <Swipeable
            key={notification.id}
            renderRightActions={(progress, dragX) => renderRightActions(notification.id, progress, dragX)}
            overshootRight={false}
            rightThreshold={40}
          >
          <TouchableOpacity
            onPress={() => handleNotificationPress(notification)}
            activeOpacity={0.7}
            className={`bg-black border-2 ${getNotificationBorderColor(notification.type)}`}
            style={{ borderRadius: r.s(16), padding: r.s(14), marginBottom: r.s(12) }}
          >
            {/* Row 1: icon + table pill. Kept deliberately free of long text so
                nothing competes for width with the message below. */}
            <View className="flex-row items-center justify-between" style={{ marginBottom: r.s(8) }}>
              <Text style={{ fontSize: r.f(18) }} allowFontScaling={false}>
                {getNotificationIcon(notification.type)}
              </Text>
              {notification.table !== 'N/A' && notification.table !== 'System' && (
                <View
                  className="bg-gold items-center justify-center"
                  style={{
                    borderRadius: r.s(8),
                    paddingVertical: r.s(5),
                    flexShrink: 0,
                    // EXPLICIT width — `minWidth` was not enough, the pill still
                    // sized itself from the ROM's short measurement and the child
                    // inherited it, rendering "B01" as "B0".
                    width: r.s(18) + String(notification.table).length * r.f(9),
                  }}
                >
                  <Text
                    className="text-black font-bold"
                    style={{ fontSize: r.f(12), width: '100%', textAlign: 'center' }}
                    allowFontScaling={false}
                  >
                    {notification.table}
                  </Text>
                </View>
              )}
            </View>

            {/* Row 2: title + message get the FULL card width. Previously they
                shared a row with the icon and pill, which squeezed the column so
                far that the text neither fitted nor wrapped. No numberOfLines —
                on a watch it is better to wrap than to silently lose words. */}
            {notification.title && (
              <Text
                className="text-white font-semibold"
                style={{ fontSize: r.f(13), width: '100%', lineHeight: r.f(17) }}
                allowFontScaling={false}
              >
                {notification.title}
              </Text>
            )}
            {notification.body && (
              <Text
                className="text-gray-300"
                style={{ fontSize: r.f(12), marginTop: r.s(3), width: '100%', lineHeight: r.f(16) }}
                allowFontScaling={false}
              >
                {notification.body}
              </Text>
            )}
            {!notification.title && !notification.body && (
              <Text
                className="text-white font-semibold"
                style={{ fontSize: r.f(13), width: '100%', lineHeight: r.f(17) }}
                allowFontScaling={false}
              >
                {notification.message}
              </Text>
            )}

            <View style={{ height: r.s(8) }} />

            {/* Time — emoji split into its own Text so the clock glyph cannot
                skew measurement of the label and truncate "1 min ago" → "1 min". */}
            {/* This ROM under-measures any Text that sizes to its own content
                and drops the final character ("ago" -> "ag"). Giving the label
                flex:1 makes it width-constrained instead of shrink-wrapped,
                which renders it in full. */}
            <View className="flex-row items-center" style={{ width: '100%' }}>
              <Text style={{ fontSize: r.f(11), marginRight: r.s(5) }} allowFontScaling={false}>
                🕐
              </Text>
              <Text
                className="text-gray-400"
                style={{ fontSize: r.f(12), flex: 1 }}
                allowFontScaling={false}
              >
                {notification.time}
              </Text>
            </View>
          </TouchableOpacity>
          </Swipeable>
        ))}

        {/* Empty State (if no notifications) */}
        {notifications.length === 0 && (
          <View className="flex-1 items-center justify-center w-full" style={{ paddingVertical: r.hp(12) }}>
            <Text style={{ fontSize: r.f(52), marginBottom: r.s(12) }} allowFontScaling={false}>✓</Text>
            <Text
              className="text-gray-400"
              style={{ fontSize: r.f(15), width: '100%', textAlign: 'center' }}
              allowFontScaling={false}
            >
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

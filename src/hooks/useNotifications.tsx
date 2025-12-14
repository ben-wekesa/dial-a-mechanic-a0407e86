import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';
import type { Json } from '@/integrations/supabase/types';

export interface Notification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  data: Json;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  sound_enabled: boolean;
  push_enabled: boolean;
  in_app_enabled: boolean;
}

export const useNotifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [preferences, setPreferences] = useState<NotificationPreferences | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const soundRef = useRef<HTMLAudioElement | null>(null);
  const soundUnlockedRef = useRef(false);

  // Prepare notification sound once on mount
  useEffect(() => {
    if (typeof Audio === 'undefined') return;
    const audio = new Audio('/notification.mp3');
    audio.preload = 'auto';
    soundRef.current = audio;

    return () => {
      soundRef.current = null;
    };
  }, []);

  // Unlock audio playback after the first user interaction
  useEffect(() => {
    if (soundUnlockedRef.current) return;

    const unlock = async () => {
      if (!soundRef.current || soundUnlockedRef.current) return;
      try {
        const originalVolume = soundRef.current.volume;
        soundRef.current.volume = 0;
        await soundRef.current.play();
        soundRef.current.pause();
        soundRef.current.currentTime = 0;
        soundRef.current.volume = originalVolume;
        soundUnlockedRef.current = true;
        window.removeEventListener('pointerdown', unlock, true);
        window.removeEventListener('touchstart', unlock, true);
      } catch (error) {
        console.debug('Sound unlock attempt failed, awaiting next interaction.', error);
      }
    };

    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('touchstart', unlock, true);

    return () => {
      window.removeEventListener('pointerdown', unlock, true);
      window.removeEventListener('touchstart', unlock, true);
    };
  }, []);

  // Fetch notifications
  const fetchNotifications = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching notifications:', error);
      return;
    }

    const typedData = (data || []) as Notification[];
    setNotifications(typedData);
    setUnreadCount(typedData.filter((n) => !n.is_read).length);
    setIsLoading(false);
  }, [user]);

  // Fetch preferences
  const fetchPreferences = useCallback(async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (error && error.code !== 'PGRST116') {
      console.error('Error fetching preferences:', error);
      return;
    }

    if (data) {
      setPreferences(data as NotificationPreferences);
    } else {
      // Create default preferences
      const { data: newPrefs } = await supabase
        .from('notification_preferences')
        .insert({ user_id: user.id })
        .select()
        .single();
      
      if (newPrefs) setPreferences(newPrefs as NotificationPreferences);
    }
  }, [user]);

  // Play notification sound
  const playSound = useCallback(() => {
    if (preferences?.sound_enabled === false) return;
    const audio = soundRef.current;
    if (!audio) return;

    audio.currentTime = 0;
    audio
      .play()
      .catch((error) => {
        console.error('Unable to play notification sound:', error);
        toast({
          title: 'Sound blocked',
          description: 'Browser prevented the sound. Interact with the page and ensure audio is allowed.',
        });
        soundUnlockedRef.current = false;
      });
  }, [preferences]);

  // Show in-app notification
  const showInAppNotification = useCallback((notification: Notification) => {
    if (preferences?.in_app_enabled !== false) {
      toast({
        title: notification.title,
        description: notification.message,
      });
    }
  }, [preferences]);

  const showSystemNotification = useCallback((notification: Notification) => {
    if (preferences?.push_enabled === false) return;
    if (typeof window === 'undefined') return;
    if (!("Notification" in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission !== 'granted') return;

    navigator.serviceWorker.ready
      .then((registration) =>
        registration.showNotification(notification.title, {
          body: notification.message,
          icon: '/favicon.ico',
          badge: '/favicon.ico',
          tag: notification.id,
          data: notification,
          vibrate: [100, 50, 100],
        })
      )
      .catch((error) => console.error('Unable to display system notification:', error));
  }, [preferences]);

  // Mark notification as read
  const markAsRead = async (notificationId: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId);

    if (!error) {
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    if (!user) return;

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);

    if (!error) {
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    }
  };

  // Update preferences
  const updatePreferences = async (updates: Partial<NotificationPreferences>) => {
    if (!user || !preferences) return;

    const { error } = await supabase
      .from('notification_preferences')
      .update(updates)
      .eq('user_id', user.id);

    if (!error) {
      setPreferences(prev => prev ? { ...prev, ...updates } : null);
      toast({
        title: 'Preferences updated',
        description: 'Your notification preferences have been saved.',
      });
    }
  };

  // Subscribe to real-time notifications
  useEffect(() => {
    if (!user) return;

    fetchNotifications();
    fetchPreferences();

    const channel = supabase
      .channel('notifications-realtime')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newNotification = payload.new as Notification;
          setNotifications(prev => [newNotification, ...prev]);
          setUnreadCount(prev => prev + 1);
          playSound();
          showInAppNotification(newNotification);
          showSystemNotification(newNotification);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchNotifications, fetchPreferences, playSound, showInAppNotification, showSystemNotification]);

  return {
    notifications,
    unreadCount,
    preferences,
    isLoading,
    markAsRead,
    markAllAsRead,
    updatePreferences,
    refetch: fetchNotifications,
  };
};

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from '@/hooks/use-toast';

// VAPID public key - must match the one configured in backend secrets
// This is the standard web-push demo key; replace with your own if you generated new keys
const VAPID_PUBLIC_KEY: string = import.meta.env.VITE_PUSH_VAPID_PUBLIC_KEY ?? 'BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U';

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export const usePushNotifications = () => {
  const { user } = useAuth();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const ensureServiceWorker = useCallback(async (): Promise<ServiceWorkerRegistration | null> => {
    if (!('serviceWorker' in navigator)) return null;

    try {
      const existing = await navigator.serviceWorker.getRegistration('/sw.js');
      if (existing) return existing;

      return await navigator.serviceWorker.register('/sw.js');
    } catch (error) {
      console.error('Error ensuring service worker registration:', error);
      toast({
        title: 'Service worker error',
        description: 'Unable to set up push notifications. Please refresh and try again.',
        variant: 'destructive',
      });
      return null;
    }
  }, []);

  useEffect(() => {
    // Check if push notifications are supported
    const supported =
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window;
    setIsSupported(supported);

    if (!supported) return;

    let active = true;

    const initialise = async () => {
      const registration = await ensureServiceWorker();
      if (!registration || !active) return;
      try {
        const subscription = await registration.pushManager.getSubscription();
        if (active) {
          setIsSubscribed(!!subscription);
        }
      } catch (error) {
        console.error('Error checking subscription:', error);
      }
    };

    initialise();

    return () => {
      active = false;
    };
  }, [ensureServiceWorker]);

  const subscribe = useCallback(async () => {
    if (!user || !isSupported) return;

    setIsLoading(true);
    try {
      const registration = await ensureServiceWorker();
      if (!registration) {
        throw new Error('Service worker registration failed');
      }

      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        toast({
          title: 'Permission denied',
          description: 'Please allow notifications in your browser settings.',
          variant: 'destructive',
        });
        return;
      }

      // Subscribe to push notifications
      const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey.buffer as ArrayBuffer,
      });

      // Save subscription to database
      const subscriptionJSON = subscription.toJSON();
      await supabase.from('push_subscriptions').upsert({
        user_id: user.id,
        endpoint: subscriptionJSON.endpoint!,
        p256dh: subscriptionJSON.keys!.p256dh,
        auth: subscriptionJSON.keys!.auth,
      });

      setIsSubscribed(true);
      toast({
        title: 'Push notifications enabled',
        description: 'You will now receive push notifications.',
      });
    } catch (error) {
      console.error('Error subscribing to push notifications:', error);
      toast({
        title: 'Error',
        description: 'Failed to enable push notifications.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, isSupported, ensureServiceWorker]);

  const unsubscribe = useCallback(async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const registration = await ensureServiceWorker();
      if (!registration) throw new Error('Service worker registration missing');
      const subscription = await registration.pushManager.getSubscription();
      
      if (subscription) {
        await subscription.unsubscribe();
        
        // Remove from database
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .eq('endpoint', subscription.endpoint);
      }

      setIsSubscribed(false);
      toast({
        title: 'Push notifications disabled',
        description: 'You will no longer receive push notifications.',
      });
    } catch (error) {
      console.error('Error unsubscribing:', error);
      toast({
        title: 'Error',
        description: 'Failed to disable push notifications.',
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, ensureServiceWorker]);
  
  useEffect(() => {
    if (!user) {
      setIsSubscribed(false);
      return;
    }

    if (!isSupported) return;

    const refreshSubscription = async () => {
      const registration = await ensureServiceWorker();
      if (!registration) return;
      try {
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      } catch (error) {
        console.error('Error refreshing subscription state:', error);
      }
    };

    refreshSubscription();
  }, [user, isSupported, ensureServiceWorker]);

  return {
    isSupported,
    isSubscribed,
    isLoading,
    subscribe,
    unsubscribe,
  };
};

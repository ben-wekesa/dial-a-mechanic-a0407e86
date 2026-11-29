import { useState, useEffect } from 'react';
import { Bell, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuth } from '@/hooks/useAuth';
import { useLocation } from 'react-router-dom';

/**
 * Asks signed-in users to enable push notifications. Never shown to
 * visitors or on the marketing landing page.
 */

export const PushNotificationPrompt = () => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const onLanding = pathname === '/';
  const { isSupported, isSubscribed, subscribe, isLoading } = usePushNotifications();
  const [isDismissed, setIsDismissed] = useState(false);
  const [shouldShow, setShouldShow] = useState(false);

  useEffect(() => {
    if (!user || onLanding || !isSupported || isSubscribed) {
      setShouldShow(false);
      return;
    }

    // Check if user has dismissed the prompt before
    const dismissedKey = `push-prompt-dismissed-${user.id}`;
    const wasDismissed = localStorage.getItem(dismissedKey);
    
    if (wasDismissed) {
      // Show again after 7 days
      const dismissedAt = parseInt(wasDismissed, 10);
      const sevenDays = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - dismissedAt < sevenDays) {
        setShouldShow(false);
        return;
      }
    }

    // Small delay before showing prompt for better UX
    const timer = setTimeout(() => {
      setShouldShow(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, [user, onLanding, isSupported, isSubscribed]);

  const handleDismiss = () => {
    if (user) {
      localStorage.setItem(`push-prompt-dismissed-${user.id}`, Date.now().toString());
    }
    setIsDismissed(true);
  };

  const handleEnable = async () => {
    await subscribe();
    setIsDismissed(true);
  };

  if (!shouldShow || isDismissed || !user || onLanding) {
    return null;
  }

  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 sm:left-auto sm:max-w-sm animate-in slide-in-from-bottom-4 fade-in duration-300">
      <Card className="border-border bg-card shadow-popover">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="flex-shrink-0 p-2 rounded-full bg-secondary">
              <Bell className="h-5 w-5 text-foreground" aria-hidden />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="mb-1 text-sm font-semibold">Turn on notifications</h4>
              <p className="text-xs text-muted-foreground mb-3">
                Get order updates on this device, even when the app is closed.
              </p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={handleEnable}
                  disabled={isLoading}
                  className="flex-1"
                >
                  {isLoading ? 'Turning on' : 'Turn on'}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleDismiss}
                  disabled={isLoading}
                >
                  Later
                </Button>
              </div>
            </div>
            <button
              onClick={handleDismiss}
              className="flex-shrink-0 p-1 rounded hover:bg-muted transition-colors"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4 text-muted-foreground" aria-hidden />
            </button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

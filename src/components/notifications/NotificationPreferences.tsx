import { Bell, Volume2, Smartphone } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { useNotifications } from '@/hooks/useNotifications';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { Button } from '@/components/ui/button';

export const NotificationPreferences = () => {
  const { preferences, updatePreferences } = useNotifications();
  const { isSupported, isSubscribed, subscribe, unsubscribe, isLoading: pushLoading } = usePushNotifications();

  if (!preferences) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center h-32">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Notification Preferences
        </CardTitle>
        <CardDescription>
          Configure how you receive notifications
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* In-App Notifications */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="in-app" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              In-App Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              Show notifications in the app
            </p>
          </div>
          <Switch
            id="in-app"
            checked={preferences.in_app_enabled}
            onCheckedChange={(checked) => updatePreferences({ in_app_enabled: checked })}
          />
        </div>

        {/* Sound */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="sound" className="flex items-center gap-2">
              <Volume2 className="h-4 w-4" />
              Notification Sound
            </Label>
            <p className="text-sm text-muted-foreground">
              Play a sound when you receive notifications
            </p>
          </div>
          <Switch
            id="sound"
            checked={preferences.sound_enabled}
            onCheckedChange={(checked) => updatePreferences({ sound_enabled: checked })}
          />
        </div>

        {/* Push Notifications */}
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="push" className="flex items-center gap-2">
              <Smartphone className="h-4 w-4" />
              Push Notifications
            </Label>
            <p className="text-sm text-muted-foreground">
              {isSupported 
                ? 'Receive notifications even when the app is closed'
                : 'Push notifications are not supported in your browser'}
            </p>
          </div>
          {isSupported ? (
            isSubscribed ? (
              <Button
                variant="outline"
                size="sm"
                onClick={unsubscribe}
                disabled={pushLoading}
              >
                {pushLoading ? 'Loading...' : 'Disable'}
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={subscribe}
                disabled={pushLoading || !preferences.push_enabled}
              >
                {pushLoading ? 'Loading...' : 'Enable'}
              </Button>
            )
          ) : (
            <Switch
              id="push"
              checked={false}
              disabled
            />
          )}
        </div>

        {isSupported && !isSubscribed && preferences.push_enabled && (
          <p className="text-xs text-muted-foreground bg-muted p-2 rounded">
            Click "Enable" to allow push notifications. Your browser will ask for permission.
          </p>
        )}
      </CardContent>
    </Card>
  );
};

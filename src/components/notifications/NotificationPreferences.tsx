/**
 * Notification settings card (in-app, sound, push) for a Settings page.
 *
 *   <NotificationPreferences />
 */
import { Bell, Smartphone, Volume2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useNotifications } from "@/hooks/useNotifications";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export const NotificationPreferences = () => {
  const { preferences, updatePreferences } = useNotifications();
  const { isSupported, isSubscribed, subscribe, unsubscribe, isLoading: pushLoading } = usePushNotifications();

  return (
    <section className="space-y-5 rounded-xl border border-border bg-card p-4 sm:p-6" aria-labelledby="notification-settings">
      <div>
        <h2 id="notification-settings" className="text-base font-bold">
          Notifications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">Choose how we tell you about your orders.</p>
      </div>

      {!preferences ? (
        <div className="space-y-4" role="status" aria-label="Loading notification settings">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between gap-4">
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <Skeleton className="h-6 w-11 rounded-full" />
            </div>
          ))}
        </div>
      ) : (
        <div className="divide-y divide-border">
          <Row
            id="in-app"
            icon={Bell}
            label="In-app notifications"
            description="Show updates in the bell at the top of the app."
            control={
              <Switch
                id="in-app"
                checked={preferences.in_app_enabled}
                onCheckedChange={(checked) => updatePreferences({ in_app_enabled: checked })}
              />
            }
          />
          <Row
            id="sound"
            icon={Volume2}
            label="Sound"
            description="Play a sound when an update arrives."
            control={
              <Switch
                id="sound"
                checked={preferences.sound_enabled}
                onCheckedChange={(checked) => updatePreferences({ sound_enabled: checked })}
              />
            }
          />
          <Row
            id="push"
            icon={Smartphone}
            label="Push notifications"
            description={
              isSupported
                ? isSubscribed
                  ? "On for this device, even when the app is closed."
                  : "Get updates on this device, even when the app is closed. Your browser will ask for permission."
                : "This browser does not support push notifications."
            }
            control={
              isSupported ? (
                isSubscribed ? (
                  <Button variant="outline" size="sm" onClick={unsubscribe} disabled={pushLoading}>
                    {pushLoading ? "Working" : "Turn off"}
                  </Button>
                ) : (
                  <Button size="sm" onClick={subscribe} disabled={pushLoading || !preferences.push_enabled}>
                    {pushLoading ? "Working" : "Turn on"}
                  </Button>
                )
              ) : (
                <Switch id="push" checked={false} disabled />
              )
            }
          />
        </div>
      )}
    </section>
  );
};

function Row({
  id,
  icon: Icon,
  label,
  description,
  control,
}: {
  id: string;
  icon: LucideIcon;
  label: string;
  description: string;
  control: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-4 first:pt-0 last:pb-0">
      <div className="min-w-0 space-y-1">
        <Label htmlFor={id} className="flex items-center gap-2">
          <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
          {label}
        </Label>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{control}</div>
    </div>
  );
}

import { usePreferences } from '../contexts/PreferencesContext';
import { useCallback } from 'react';

interface NotificationType {
  type: string;
  enabled: boolean;
  channels?: ('email' | 'browser' | 'in-app')[];
}

export function useNotificationPreferences() {
  const { preferences, updatePreferences } = usePreferences();

  const isNotificationEnabled = useCallback((type: string): boolean => {
    return preferences.notification_preferences[type]?.enabled ?? true;
  }, [preferences.notification_preferences]);

  const updateNotificationType = useCallback(async (type: string, settings: Partial<NotificationType>) => {
    const updated = {
      ...preferences.notification_preferences,
      [type]: {
        ...preferences.notification_preferences[type],
        ...settings,
      },
    };
    await updatePreferences({ notification_preferences: updated });
  }, [preferences.notification_preferences, updatePreferences]);

  const isInQuietHours = useCallback((): boolean => {
    if (!preferences.quiet_hours_start || !preferences.quiet_hours_end) return false;
    
    const now = new Date();
    const currentTime = now.getHours() * 60 + now.getMinutes();
    const [startHour, startMin] = preferences.quiet_hours_start.split(':').map(Number);
    const [endHour, endMin] = preferences.quiet_hours_end.split(':').map(Number);
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    if (startTime < endTime) {
      return currentTime >= startTime && currentTime < endTime;
    } else {
      return currentTime >= startTime || currentTime < endTime;
    }
  }, [preferences.quiet_hours_start, preferences.quiet_hours_end]);

  const updateQuietHours = useCallback(async (start: string | undefined, end: string | undefined) => {
    await updatePreferences({
      quiet_hours_start: start,
      quiet_hours_end: end,
    });
  }, [updatePreferences]);

  return {
    preferences: preferences.notification_preferences,
    isNotificationEnabled,
    updateNotificationType,
    emailDigestsEnabled: preferences.email_digests_enabled,
    digestFrequency: preferences.digest_frequency,
    isInQuietHours: isInQuietHours(),
    updateQuietHours,
    updateEmailDigests: async (enabled: boolean) => {
      await updatePreferences({ email_digests_enabled: enabled });
    },
    updateDigestFrequency: async (frequency: string) => {
      await updatePreferences({ digest_frequency: frequency });
    },
  };
}

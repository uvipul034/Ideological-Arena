import { useEffect, useRef } from 'react';
import { supabase } from '@/db/supabase';
import { profilesApi } from '@/db/api';

/**
 * Hook to automatically track and update user's online status
 * Updates status on mount, activity, and clears on unmount
 */
export function useOnlineStatus() {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const activityTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let userId: string | null = null;

    const updateOnlineStatus = async (isOnline: boolean) => {
      if (!userId) return;
      
      try {
        await profilesApi.updateOnlineStatus(userId, isOnline);
      } catch (error) {
        console.error('Failed to update online status:', error);
      }
    };

    const handleActivity = () => {
      // Clear existing timeout
      if (activityTimeoutRef.current) {
        clearTimeout(activityTimeoutRef.current);
      }

      // Set user as online
      updateOnlineStatus(true);

      // Set timeout to mark as offline after 5 minutes of inactivity
      activityTimeoutRef.current = setTimeout(() => {
        updateOnlineStatus(false);
      }, 5 * 60 * 1000); // 5 minutes
    };

    const initializeOnlineStatus = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        userId = user.id;

        // Set initial online status
        await updateOnlineStatus(true);

        // Update online status every 2 minutes
        intervalRef.current = setInterval(() => {
          updateOnlineStatus(true);
        }, 2 * 60 * 1000); // 2 minutes

        // Listen for user activity
        const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
        events.forEach(event => {
          window.addEventListener(event, handleActivity);
        });

        // Initial activity trigger
        handleActivity();
      } catch (error) {
        console.error('Failed to initialize online status:', error);
      }
    };

    initializeOnlineStatus();

    // Cleanup
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (activityTimeoutRef.current) {
        clearTimeout(activityTimeoutRef.current);
      }
      if (userId) {
        updateOnlineStatus(false);
      }

      // Remove event listeners
      const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
      events.forEach(event => {
        window.removeEventListener(event, handleActivity);
      });
    };
  }, []);
}

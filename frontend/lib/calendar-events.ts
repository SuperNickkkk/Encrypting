import { useEffect } from 'react';

/**
 * Calendar refresh event system
 * Allows calendar components to refresh when practice data updates
 */

const CALENDAR_REFRESH_EVENT = 'calendar-refresh';

/**
 * Trigger a calendar refresh across all calendar components
 * Call this after practice session completes
 */
export function triggerCalendarRefresh(): void {
  window.dispatchEvent(new CustomEvent(CALENDAR_REFRESH_EVENT));
}

/**
 * Hook to listen for calendar refresh events
 * @param callback - Function to call when refresh is triggered
 */
export function useCalendarRefresh(callback: () => void): void {
  useEffect(() => {
    const handleRefresh = () => {
      console.log('📅 Calendar refresh triggered');
      callback();
    };

    window.addEventListener(CALENDAR_REFRESH_EVENT, handleRefresh);
    return () => {
      window.removeEventListener(CALENDAR_REFRESH_EVENT, handleRefresh);
    };
  }, [callback]);
}

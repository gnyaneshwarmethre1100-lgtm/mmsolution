import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { syncTrackingSession, trackPageVisit, getOrCreateSessionId, isQuotaExceeded } from '../lib/tracker';
import { doc, updateDoc } from 'firebase/firestore';
import { db, safeFirestoreWrite } from '../lib/firebase';

export default function UserTracker() {
  const { user } = useStore();
  const location = useLocation();
  const secondsRef = useRef<number>(0);
  const userRef = useRef<any>(null);

  // Sync user state reference for the background interval
  useEffect(() => {
    userRef.current = user;
    syncTrackingSession(user);
  }, [user]);

  // Track page navigation changes
  useEffect(() => {
    trackPageVisit(location.pathname);
  }, [location.pathname]);

  // Handle active session time increments
  useEffect(() => {
    const storedTime = sessionStorage.getItem('mm_time_spent');
    if (storedTime) {
      secondsRef.current = parseInt(storedTime, 10);
    }

    const sessionId = getOrCreateSessionId();

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        secondsRef.current += 1;
        sessionStorage.setItem('mm_time_spent', secondsRef.current.toString());

        // Sync time spent to Firestore every 30 seconds if quota not exceeded
        if (secondsRef.current % 30 === 0 && !isQuotaExceeded()) {
          safeFirestoreWrite(async () => {
            const docRef = doc(db, 'user_sessions', sessionId);
            await updateDoc(docRef, {
              timeSpent: secondsRef.current,
              lastActiveTime: new Date().toISOString(),
              status: 'Active'
            });
          });
        }
      }
    }, 1000);

    // Keep session updated on visibility changes
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncTrackingSession(userRef.current);
      }
    };

    const handleUnload = () => {
      if (isQuotaExceeded()) return;
      safeFirestoreWrite(async () => {
        const docRef = doc(db, 'user_sessions', sessionId);
        await updateDoc(docRef, {
          status: 'Logged Out',
          logoutTime: new Date().toISOString(),
        });
      });
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handleUnload);
      handleUnload();
    };
  }, []);

  return null; // Silent global background tracker
}

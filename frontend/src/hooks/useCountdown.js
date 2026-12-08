import { useEffect, useMemo, useState } from "react";

/**
 * Computes remaining seconds from an absolute server deadline timestamp
 * instead of decrementing a counter, so tab throttling and page refreshes
 * never cause timer drift.
 */
export function useCountdown(
  deadlineISO,
  serverTimeISO = null,
  onExpire = null,
) {
  const offsetMs = useMemo(() => {
    if (!serverTimeISO) return 0;
    const serverMs = new Date(serverTimeISO).getTime();
    if (Number.isNaN(serverMs)) return 0;
    return serverMs - Date.now();
  }, [serverTimeISO]);

  const computeRemaining = () => {
    if (!deadlineISO) return 0;
    const deadlineMs = new Date(deadlineISO).getTime();
    if (Number.isNaN(deadlineMs)) return 0;
    const estimatedServerNow = Date.now() + offsetMs;
    return Math.max(0, Math.ceil((deadlineMs - estimatedServerNow) / 1000));
  };

  const [secondsLeft, setSecondsLeft] = useState(computeRemaining);

  useEffect(() => {
    if (!deadlineISO) return;

    let expiredNotified = false;
    const tick = () => {
      const remaining = computeRemaining();
      setSecondsLeft(remaining);
      if (remaining <= 0 && !expiredNotified) {
        expiredNotified = true;
        if (typeof onExpire === "function") onExpire();
      }
    };

    tick();
    const timer = setInterval(tick, 500);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deadlineISO, offsetMs]);

  return {
    secondsLeft,
    isExpired: Boolean(deadlineISO) && secondsLeft <= 0,
    isWarning: secondsLeft > 60 && secondsLeft <= 180,
    isUrgent: secondsLeft > 0 && secondsLeft <= 60,
  };
}

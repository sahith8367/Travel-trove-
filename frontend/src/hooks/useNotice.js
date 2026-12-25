import { useCallback, useEffect, useRef, useState } from 'react';

export function useNotice(durationMs = 3500) {
  const [notice, setNotice] = useState('');
  const timerRef = useRef(null);

  const showNotice = useCallback((text, ms = durationMs) => {
    setNotice(text);
    clearTimeout(timerRef.current);
    if (text && ms > 0) {
      timerRef.current = setTimeout(() => setNotice(''), ms);
    }
  }, [durationMs]);

  const clearNotice = useCallback(() => {
    clearTimeout(timerRef.current);
    setNotice('');
  }, []);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  return { notice, showNotice, clearNotice };
}

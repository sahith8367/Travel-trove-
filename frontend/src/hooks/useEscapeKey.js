import { useEffect } from 'react';

export function useEscapeKey(onEscape) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onEscape();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEscape]);
}

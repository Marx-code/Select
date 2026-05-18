import { useState, useEffect, useCallback } from 'react';

// Hook to auto-refresh data when localStorage changes
export function useStorageData(getter) {
  const [data, setData] = useState(getter);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const handler = () => setVersion((v) => v + 1);
    window.addEventListener('data-updated', handler);
    return () => window.removeEventListener('data-updated', handler);
  }, []);

  useEffect(() => {
    setData(getter());
  }, [version]);

  return data;
}

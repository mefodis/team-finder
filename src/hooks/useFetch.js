import { useState, useEffect, useCallback } from 'react';

export function useFetch(url) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(!!url);
  const [error, setError] = useState(null);

  const run = useCallback(async (target) => {
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(target);
      if (!res.ok) throw new Error(`Ошибка сервера: ${res.status}`);
      setData(await res.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { run(url); }, [url, run]);

  const refetch = useCallback(() => run(url), [run, url]);

  return { data, loading, error, refetch };
}

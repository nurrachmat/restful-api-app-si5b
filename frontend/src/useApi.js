import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Mengambil data GET dari backend; panggil reload() untuk memuat ulang.
export function useApi(path) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [versi, setVersi] = useState(0);

  useEffect(() => {
    let batal = false;
    setLoading(true);
    api(path)
      .then((d) => { if (!batal) { setData(d); setError(null); } })
      .catch((e) => { if (!batal) setError(e); })
      .finally(() => { if (!batal) setLoading(false); });
    return () => { batal = true; };
  }, [path, versi]);

  const reload = useCallback(() => setVersi((v) => v + 1), []);
  return { data, error, loading, reload };
}

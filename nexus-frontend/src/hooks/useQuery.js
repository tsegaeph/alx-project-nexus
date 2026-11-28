import { useCallback, useEffect, useState } from "react";
import api from "../api/axios";

/**
 * Minimal GET hook: refetches when `url` changes, aborts stale requests,
 * and supports DRF pagination via `loadMore()` (follows the `next` link).
 * Pass url = null to skip.
 */
export default function useQuery(url) {
  const [state, setState] = useState({ url: null, data: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);
  const [extra, setExtra] = useState({ url: null, results: [], next: undefined });
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    if (!url) return undefined;
    const controller = new AbortController();
    api
      .get(url, { signal: controller.signal })
      .then((res) => setState({ url, data: res.data, error: null }))
      .catch((error) => {
        if (!controller.signal.aborted) setState({ url, data: null, error });
      });
    return () => controller.abort();
  }, [url, reloadKey]);

  const isCurrent = state.url === url;
  const data = isCurrent ? state.data : null;
  const extraForUrl = extra.url === url ? extra : { results: [], next: undefined };

  // Paginated responses: merge pages fetched with loadMore().
  const paginated = data && Array.isArray(data.results);
  const results = paginated ? [...data.results, ...extraForUrl.results] : null;
  const next = paginated ? (extraForUrl.next !== undefined ? extraForUrl.next : data.next) : null;

  const loadMore = useCallback(async () => {
    if (!next || loadingMore) return;
    setLoadingMore(true);
    try {
      const res = await api.get(next);
      setExtra((prev) => ({
        url,
        results: [...(prev.url === url ? prev.results : []), ...res.data.results],
        next: res.data.next,
      }));
    } finally {
      setLoadingMore(false);
    }
  }, [next, loadingMore, url]);

  const reload = useCallback(() => {
    setExtra({ url: null, results: [], next: undefined });
    setReloadKey((k) => k + 1);
  }, []);

  return {
    data,
    results,
    count: paginated ? data.count : undefined,
    next,
    error: isCurrent ? state.error : null,
    loading: Boolean(url) && !isCurrent,
    loadingMore,
    loadMore,
    reload,
  };
}

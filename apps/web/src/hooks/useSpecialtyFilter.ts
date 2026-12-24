import { useCallback, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { isSlug } from '../lib/slug';

const PARAM = 'specialty';

/**
 * The selected specialty lives in the URL (`?specialty=<slug>`), so refresh,
 * back/forward and shared links all restore the same filter.
 */
export function useSpecialtyFilter() {
  const [searchParams, setSearchParams] = useSearchParams();
  const raw = searchParams.get(PARAM);
  const isMalformed = raw !== null && !isSlug(raw);
  const selected = raw !== null && !isMalformed ? raw : undefined;

  // Drop a malformed value so the URL only ever shows the applied filter.
  useEffect(() => {
    if (isMalformed) {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete(PARAM);
          return next;
        },
        { replace: true },
      );
    }
  }, [isMalformed, setSearchParams]);

  const select = useCallback(
    (slug: string | undefined) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);

        if (slug) {
          next.set(PARAM, slug);
        } else {
          next.delete(PARAM);
        }

        return next;
      });
    },
    [setSearchParams],
  );

  return { selected, select };
}

import { useCallback, useEffect, useState } from 'react';

export const REQUEST_TIMEOUT_MS = 10_000;

export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

/**
 * Shared request lifecycle: loading -> success | error, a timeout, retry, and
 * cancellation of superseded requests so a slow stale response can never
 * overwrite a newer one.
 *
 * `load` must be stable (module-level or memoised with useCallback); a new
 * `load` identity starts a new request, which is how callers react to
 * changed inputs such as a filter.
 */
export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<RequestState<T>>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    async function run() {
      setState({ status: 'loading' });

      const timeoutPromise = new Promise<never>((_, reject) => {
        timeoutId = setTimeout(() => {
          timedOut = true;
          controller.abort();
          reject(new Error('Request timed out'));
        }, REQUEST_TIMEOUT_MS);
      });

      try {
        const data = await Promise.race([
          load(controller.signal),
          timeoutPromise,
        ]);

        // A superseded request can still settle (e.g. its body was already
        // read); never let it overwrite the newer request's state.
        if (controller.signal.aborted) {
          return;
        }

        setState({ status: 'success', data });
      } catch (error) {
        if (controller.signal.aborted && !timedOut) {
          return;
        }

        setState({
          status: 'error',
          message: timedOut
            ? 'The request timed out. Please try again.'
            : error instanceof Error
              ? error.message
              : 'Something went wrong',
        });
      } finally {
        if (timeoutId !== undefined) {
          clearTimeout(timeoutId);
        }
      }
    }

    void run();

    return () => {
      controller.abort();

      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
      }
    };
  }, [load, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  return {
    ...state,
    retry,
  };
}

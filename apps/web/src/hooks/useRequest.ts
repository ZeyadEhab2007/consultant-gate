
import { useCallback, useEffect, useRef, useState } from 'react';

export const REQUEST_TIMEOUT_MS = 10_000;

export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

type StoredRequestState<T> = {
  requestKey: string;
  attempt: number;
  state: RequestState<T>;
};

export function useRequest<T>(
  load: (signal: AbortSignal) => Promise<T>,
  requestKey: string,
) {
  const [attempt, setAttempt] = useState(0);

  const [stored, setStored] = useState<StoredRequestState<T>>({
    requestKey,
    attempt: 0,
    state: { status: 'loading' },
  });

  const requestId = useRef(0);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
    const controller = new AbortController();

    let timedOut = false;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;


    async function run() {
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

        if (
          controller.signal.aborted ||
          currentRequestId !== requestId.current
        ) {
          return;
        }

        setStored({
          requestKey,
          attempt,
          state: { status: 'success', data },
        });
      } catch (error) {
        if (
          (controller.signal.aborted && !timedOut) ||
          currentRequestId !== requestId.current
        ) {
          return;
        }

        setStored({
          requestKey,
          attempt,
          state: {
            status: 'error',
            message: timedOut
              ? 'The request timed out. Please try again.'
              : error instanceof Error
                ? error.message
                : 'Something went wrong',
          },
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
  }, [load, requestKey, attempt]);

  const retry = useCallback(() => {
    setAttempt((current) => current + 1);
  }, []);

  const state =
    stored.requestKey === requestKey && stored.attempt === attempt
      ? stored.state
      : { status: 'loading' as const };

  return {
    ...state,
    retry,
  };
}

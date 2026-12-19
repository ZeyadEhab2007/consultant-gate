import { useCallback, useEffect, useRef, useState } from 'react';

export const REQUEST_TIMEOUT_MS = 10_000;

export type RequestState<T> =
  | { status: 'loading' }
  | { status: 'success'; data: T }
  | { status: 'error'; message: string };

export function useRequest<T>(load: (signal: AbortSignal) => Promise<T>) {
  const [state, setState] = useState<RequestState<T>>({
    status: 'loading',
  });

  const [attempt, setAttempt] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    const currentRequestId = ++requestId.current;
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

        if (
          controller.signal.aborted ||
          currentRequestId !== requestId.current
        ) {
          return;
        }

        setState({ status: 'success', data });
      } catch (error) {
        if (
          (controller.signal.aborted && !timedOut) ||
          currentRequestId !== requestId.current
        ) {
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

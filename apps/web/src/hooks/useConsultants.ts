
import { useCallback } from 'react';
import { getConsultants } from '../services/consultants.service';
import { useRequest } from './useRequest';

export function useConsultants(specialty: string | undefined) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const response = await getConsultants({ specialty }, signal);
      return response.data;
    },
    [specialty],
  );

  const requestKey =
    specialty === undefined
      ? 'consultants:all'
      : `consultants:specialty:${specialty}`;

  return useRequest(load, requestKey);
}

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

  return useRequest(load);
}

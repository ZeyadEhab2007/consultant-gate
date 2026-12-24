import { getSpecialties } from '../services/specialties.service';
import { useRequest } from './useRequest';

async function loadSpecialties(signal: AbortSignal) {
  const response = await getSpecialties(signal);
  return response.data;
}

export function useSpecialties() {
return useRequest(loadSpecialties, 'specialties:all');}

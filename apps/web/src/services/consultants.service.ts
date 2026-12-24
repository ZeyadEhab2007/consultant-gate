import { env } from '../config/env';
import type {
  Consultant,
  ConsultantsFilter,
  ConsultantsResponse,
  ConsultantSpecialty,
} from './consultants.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isConsultantSpecialty(value: unknown): value is ConsultantSpecialty {
  return (
    isRecord(value) &&
    typeof value.slug === 'string' &&
    typeof value.name === 'string'
  );
}

function isConsultant(value: unknown): value is Consultant {
  return (
    isRecord(value) &&
    typeof value.slug === 'string' &&
    typeof value.displayName === 'string' &&
    typeof value.headline === 'string' &&
    typeof value.shortBio === 'string' &&
    Array.isArray(value.specialties) &&
    value.specialties.every(isConsultantSpecialty)
  );
}

function isConsultantsResponse(value: unknown): value is ConsultantsResponse {
  return (
    isRecord(value) &&
    value.status === 'ok' &&
    Array.isArray(value.data) &&
    value.data.every(isConsultant)
  );
}

export function buildConsultantsUrl(filter: ConsultantsFilter = {}): string {
  const url = new URL(`${env.apiUrl}/api/consultants`);

  if (filter.specialty) {
    url.searchParams.set('specialty', filter.specialty);
  }

  return url.toString();
}

export async function getConsultants(
  filter: ConsultantsFilter = {},
  signal?: AbortSignal,
): Promise<ConsultantsResponse> {
  const response = await fetch(buildConsultantsUrl(filter), { signal });

  if (!response.ok) {
    throw new Error(`Failed to fetch consultants: ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!isConsultantsResponse(data)) {
    throw new Error('Invalid consultants response');
  }

  return data;
}

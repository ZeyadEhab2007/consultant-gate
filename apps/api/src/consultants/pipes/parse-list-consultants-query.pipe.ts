import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

import { isSlug, SLUG_MAX_LENGTH } from '../../common/validation/slug';
import { ListConsultantsQuery } from '../dto/list-consultants-query.dto';

const SUPPORTED_PARAMS = new Set(['specialty']);

/**
 * Validates `GET /api/consultants` query input.
 *
 * - No params: list every published consultant.
 * - `specialty`: exactly one well-formed slug. A repeated param, an empty
 *   value, or a malformed slug is a 400; a well-formed slug that matches no
 *   active specialty is a valid filter that returns an empty list.
 * - Any other param is rejected so typos (e.g. `speciality`) fail loudly
 *   instead of silently returning the unfiltered list.
 */
@Injectable()
export class ParseListConsultantsQueryPipe implements PipeTransform<
  unknown,
  ListConsultantsQuery
> {
  transform(value: unknown): ListConsultantsQuery {
    const query =
      typeof value === 'object' && value !== null
        ? (value as Record<string, unknown>)
        : {};

    const unsupported = Object.keys(query).filter(
      (key) => !SUPPORTED_PARAMS.has(key),
    );

    if (unsupported.length > 0) {
      throw new BadRequestException(
        `Unsupported query parameter(s): ${unsupported.join(', ')}`,
      );
    }

    const { specialty } = query;

    if (specialty === undefined) {
      return {};
    }

    if (!isSlug(specialty)) {
      throw new BadRequestException(
        `specialty must be a single slug of lowercase letters, digits and hyphens (max ${SLUG_MAX_LENGTH} characters)`,
      );
    }

    return { specialtySlug: specialty };
  }
}

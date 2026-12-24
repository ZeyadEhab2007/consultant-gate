/**
 * Slug format shared with the database CHECK constraints on `specialties.slug`
 * and `consultant_profiles.slug`: lowercase letters and digits, with single
 * hyphens between segments.
 */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const SLUG_MAX_LENGTH = 150;

export function isSlug(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length <= SLUG_MAX_LENGTH &&
    SLUG_PATTERN.test(value)
  );
}

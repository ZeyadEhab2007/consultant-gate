export class ConsultantSpecialtyResponseDto {
  slug: string;
  name: string;
}

/**
 * Public consultant card. Only fields listed here may leave the API; the
 * internal id, publication status and timestamps are deliberately absent.
 */
export class ConsultantCardResponseDto {
  slug: string;
  displayName: string;
  headline: string;
  shortBio: string;
  specialties: ConsultantSpecialtyResponseDto[];
}

export interface ConsultantSpecialty {
  slug: string;
  name: string;
}

export interface Consultant {
  slug: string;
  displayName: string;
  headline: string;
  shortBio: string;
  specialties: ConsultantSpecialty[];
}

export interface ConsultantsResponse {
  status: 'ok';
  data: Consultant[];
}

export interface ConsultantsFilter {
  specialty?: string;
}

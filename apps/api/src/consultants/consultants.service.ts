import { Injectable } from '@nestjs/common';

import { toPublicConsultantCards } from './consultant-public.mapper';
import { ConsultantsResponseDto } from './dto/consultants-response.dto';
import { ListConsultantsQuery } from './dto/list-consultants-query.dto';
import { PublishedConsultantsQuery } from './published-consultants.query';

@Injectable()
export class ConsultantsService {
  constructor(private readonly consultantsQuery: PublishedConsultantsQuery) {}

  async findPublished(
    query: ListConsultantsQuery,
  ): Promise<ConsultantsResponseDto> {
    const profiles = await this.consultantsQuery.findProfiles(query);
    const specialties = await this.consultantsQuery.findActiveSpecialties(
      profiles.map((profile) => profile.id),
    );

    return {
      status: 'ok',
      data: toPublicConsultantCards(profiles, specialties),
    };
  }
}

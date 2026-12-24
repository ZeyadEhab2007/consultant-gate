import { Controller, Get, Query } from '@nestjs/common';

import { ConsultantsService } from './consultants.service';
import { ConsultantsResponseDto } from './dto/consultants-response.dto';
import { ListConsultantsQuery } from './dto/list-consultants-query.dto';
import { ParseListConsultantsQueryPipe } from './pipes/parse-list-consultants-query.pipe';

@Controller('api/consultants')
export class ConsultantsController {
  constructor(private readonly consultantsService: ConsultantsService) {}

  @Get()
  findAll(
    @Query(ParseListConsultantsQueryPipe) query: ListConsultantsQuery,
  ): Promise<ConsultantsResponseDto> {
    return this.consultantsService.findPublished(query);
  }
}

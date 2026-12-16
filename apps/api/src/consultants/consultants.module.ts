import { Module } from '@nestjs/common';

import { ConsultantsController } from './consultants.controller';
import { ConsultantsService } from './consultants.service';
import { PublishedConsultantsQuery } from './published-consultants.query';

@Module({
  controllers: [ConsultantsController],
  providers: [ConsultantsService, PublishedConsultantsQuery],
})
export class ConsultantsModule {}

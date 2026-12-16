import { ConsultantCardResponseDto } from './consultant-card-response.dto';

export class ConsultantsResponseDto {
  status: 'ok';
  data: ConsultantCardResponseDto[];
}

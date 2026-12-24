import { Entity, Index, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';

import { ConsultantProfileEntity } from './consultant-profile.entity';
import { SpecialtyEntity } from '../../specialties/entities/specialty.entity';

@Index('idx_profile_specialties_specialty', [
  'specialtyId',
  'consultantProfileId',
])
@Entity({ name: 'consultant_profile_specialties' })
export class ConsultantProfileSpecialtyEntity {
  @PrimaryColumn({ name: 'consultant_profile_id', type: 'uuid' })
  consultantProfileId: string;

  @PrimaryColumn({ name: 'specialty_id', type: 'uuid' })
  specialtyId: string;

  @ManyToOne(
    () => ConsultantProfileEntity,
    (consultantProfile) => consultantProfile.specialties,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'consultant_profile_id' })
  consultantProfile: ConsultantProfileEntity;

  @ManyToOne(
    () => SpecialtyEntity,
    (specialty) => specialty.consultantProfiles,
    { onDelete: 'RESTRICT' },
  )
  @JoinColumn({ name: 'specialty_id' })
  specialty: SpecialtyEntity;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ConsultantProfileSpecialtyEntity } from './consultant-profile-specialty.entity';

export type PublicationStatus = 'draft' | 'published';

@Entity({ name: 'consultant_profiles' })
export class ConsultantProfileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150, unique: true })
  slug: string;

  @Column({ name: 'display_name', type: 'varchar', length: 150 })
  displayName: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  headline: string | null;

  @Column({ name: 'short_bio', type: 'text', nullable: true })
  shortBio: string | null;

  @Column({
    name: 'publication_status',
    type: 'varchar',
    length: 20,
    default: 'draft',
  })
  publicationStatus: PublicationStatus;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;

  @OneToMany(
    () => ConsultantProfileSpecialtyEntity,
    (profileSpecialty) => profileSpecialty.consultantProfile,
  )
  specialties: ConsultantProfileSpecialtyEntity[];
}

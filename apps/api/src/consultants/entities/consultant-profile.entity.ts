import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

import { ConsultantProfileSpecialtyEntity } from './consultant-profile-specialty.entity';

export type PublicationStatus = 'draft' | 'published';

@Index('idx_consultant_profiles_published', ['slug'], {
  where: "publication_status = 'published'",
})
@Check(
  'ck_consultant_profiles_publication_status',
  `"publication_status" IN ('draft', 'published')`,
)
@Check(
  'ck_consultant_profiles_display_name_not_blank',
  `"display_name" ~ '[^[:space:]]'`,
)
@Check(
  'ck_published_profile_required_fields',
  `"publication_status" = 'draft' OR (
    "headline" IS NOT NULL
    AND "headline" ~ '[^[:space:]]'
    AND "short_bio" IS NOT NULL
    AND "short_bio" ~ '[^[:space:]]'
  )`,
)
@Check(
  'ck_consultant_profiles_slug_format',
  `"slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`,
)
@Index('uq_consultant_profiles_slug', ['slug'], { unique: true })
@Entity({ name: 'consultant_profiles' })
export class ConsultantProfileEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 150 })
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

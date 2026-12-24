# Consultant Profiles Database Design

## Overview

The consultant profile model stores consultant information separately from
specialties and connects both through a dedicated relationship table.

The database is the source of truth for profile data and relationship
integrity. PostgreSQL constraints enforce the rules even when data is written
outside the application.

## Tables

### consultant_profiles

Stores consultant profile information.

| Column             | Description                    |
| ------------------ | ------------------------------ |
| id                 | UUID primary key               |
| slug               | Unique URL-friendly identifier |
| display_name       | Consultant's display name      |
| headline           | Short professional headline    |
| short_bio          | Short biography                |
| publication_status | `draft` or `published`         |
| created_at         | Creation timestamp             |
| updated_at         | Last update timestamp          |

Draft profiles may omit the headline and short biography.
Published profiles must provide both fields with non-empty values.

Slugs must contain lowercase letters, numbers, and single hyphens between
segments.

### specialties

Stores the available consultant specialties.

This table is shared with the existing specialties feature.

### consultant_profile_specialties

Connects consultant profiles to specialties.

| Column                | Description                        |
| --------------------- | ---------------------------------- |
| consultant_profile_id | Foreign key to consultant_profiles |
| specialty_id          | Foreign key to specialties         |

The pair `(consultant_profile_id, specialty_id)` is the composite primary
key, preventing duplicate relationships.

## Relationship Cardinality

The database supports a many-to-many relationship:

- A consultant profile can have multiple specialties.
- A specialty can be assigned to multiple consultant profiles.

The current product decision may restrict the user interface to one specialty
per consultant, but the database model supports multiple specialties.

## Referential Integrity

PostgreSQL enforces the following rules:

- Deleting a consultant profile cascades to its specialty relationships.
- Deleting a specialty referenced by a consultant profile is restricted.
- Relationships cannot reference non-existing profiles or specialties.
- Duplicate consultant-specialty pairs are rejected.

## Indexes

- The unique constraint on `consultant_profiles.slug` creates an index for
  unique slug lookup.
- The composite primary key on the relationship table supports lookups by
  consultant profile.
- The index on `(specialty_id, consultant_profile_id)` supports finding
  consultant profiles by specialty.

## Supported Queries

The current schema supports:

- Finding a consultant profile by its unique slug.
- Listing specialties assigned to a consultant.
- Finding consultant profiles assigned to a specialty.
- Filtering profiles by publication status.
- Retrieving published profiles without requiring a specialty relationship.

## Publication Rules

A profile can have one of two publication states:

- `draft`: headline and short biography may be empty.
- `published`: headline and short biography are required.

The database enforces valid publication states and required fields for
published profiles through CHECK constraints.

## Source of Truth

PostgreSQL is the final authority for:

- Unique slugs.
- Valid publication states.
- Required published-profile fields.
- Valid foreign-key references.
- Duplicate relationship prevention.

TypeScript types and application-level validation improve developer
experience, but they do not replace database constraints.

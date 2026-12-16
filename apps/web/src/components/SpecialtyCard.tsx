import type { Specialty } from '../services/specialties.types';

type SpecialtyCardProps = {
  specialty: Specialty;
  selected: boolean;
  onToggle: (slug: string) => void;
};

export function SpecialtyCard({
  specialty,
  selected,
  onToggle,
}: SpecialtyCardProps) {
  return (
    <li
      className={
        selected ? 'specialty-card specialty-card--selected' : 'specialty-card'
      }
    >
      <span className="specialty-card__mark" aria-hidden="true">
        {specialty.name.charAt(0).toUpperCase()}
      </span>
      <h3 className="specialty-card__name">{specialty.name}</h3>
      {specialty.description && (
        <p className="specialty-card__description">{specialty.description}</p>
      )}
      <button
        type="button"
        className="specialty-card__toggle"
        aria-pressed={selected}
        onClick={() => onToggle(specialty.slug)}
      >
        Show consultants
        <span className="visually-hidden"> in {specialty.name}</span>
      </button>
    </li>
  );
}

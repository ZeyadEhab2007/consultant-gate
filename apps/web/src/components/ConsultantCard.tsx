import type { Consultant } from '../services/consultants.types';

type ConsultantCardProps = {
  consultant: Consultant;
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export function ConsultantCard({ consultant }: ConsultantCardProps) {
  return (
    <li className="consultant-card">
      <div className="consultant-card__top">
        <span className="consultant-card__avatar" aria-hidden="true">
          {initials(consultant.displayName)}
        </span>
        <div>
          <h3 className="consultant-card__name">{consultant.displayName}</h3>
          <p className="consultant-card__headline">{consultant.headline}</p>
        </div>
      </div>
      <p className="consultant-card__bio">{consultant.shortBio}</p>
      {consultant.specialties.length > 0 && (
        <ul className="tags" aria-label="Specialties">
          {consultant.specialties.map((specialty) => (
            <li key={specialty.slug} className="tag">
              {specialty.name}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

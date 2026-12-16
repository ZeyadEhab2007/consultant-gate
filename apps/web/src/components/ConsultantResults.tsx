import type { RequestState } from '../hooks/useRequest';
import type { Consultant } from '../services/consultants.types';
import { ConsultantCard } from './ConsultantCard';

const SKELETON_COUNT = 3;

type ConsultantResultsProps = {
  state: RequestState<Consultant[]>;
  /** Display label of the active filter, or undefined for "all". */
  filterLabel: string | undefined;
  onRetry: () => void;
  onClearFilter: () => void;
};

function countLabel(count: number, filterLabel: string | undefined): string {
  const noun = count === 1 ? 'consultant' : 'consultants';
  return filterLabel
    ? `${count} ${noun} in ${filterLabel}`
    : `${count} ${noun}`;
}

export function ConsultantResults({
  state,
  filterLabel,
  onRetry,
  onClearFilter,
}: ConsultantResultsProps) {
  if (state.status === 'loading') {
    return (
      <div role="status">
        <span className="visually-hidden">Loading consultants</span>
        <ul className="grid" aria-hidden="true">
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <li key={index} className="consultant-card skeleton">
              <span className="skeleton__block skeleton__mark" />
              <span className="skeleton__block skeleton__line" />
              <span className="skeleton__block skeleton__line skeleton__line--short" />
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (state.status === 'error') {
    return (
      <div className="state" role="alert">
        <h3 className="state__title">We couldn’t load the consultants</h3>
        <p className="state__text">Check your connection and try again.</p>
        <button type="button" className="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  const consultants = state.data;

  return (
    <>
      <p className="results__count" aria-live="polite">
        {countLabel(consultants.length, filterLabel)}
      </p>

      {consultants.length > 0 ? (
        <ul className="grid">
          {consultants.map((consultant) => (
            <ConsultantCard key={consultant.slug} consultant={consultant} />
          ))}
        </ul>
      ) : filterLabel ? (
        <div className="state">
          <h3 className="state__title">No consultants in {filterLabel} yet</h3>
          <p className="state__text">
            Try another specialty or browse everyone.
          </p>
          <button type="button" className="button" onClick={onClearFilter}>
            Show all consultants
          </button>
        </div>
      ) : (
        <div className="state">
          <h3 className="state__title">No consultants yet</h3>
          <p className="state__text">
            Consultants will appear here once their profiles are published.
          </p>
        </div>
      )}
    </>
  );
}

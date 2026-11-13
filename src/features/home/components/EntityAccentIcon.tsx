import {
  entityIconColorClasses,
  entityIconOptions,
  entityIconRegistry,
} from '../../../shared/ui/entity-icons/entity-icon-registry';

export function EntityAccentIcon({
  iconId,
  size = 'card',
  className = '',
}: {
  iconId: number;
  size?: 'picker' | 'card' | 'row';
  className?: string;
}) {
  const icon =
    entityIconOptions.find((candidate) => candidate.id === iconId) ??
    entityIconRegistry['workspace-folder'];
  const boxSize = size === 'picker' ? 'size-10' : size === 'row' ? 'size-7' : 'size-8';
  const glyphSize = size === 'picker' ? 'size-5' : size === 'row' ? 'size-4' : 'size-[17px]';

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-lg ${boxSize} ${entityIconColorClasses[icon.color]} ${className}`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={glyphSize}
      >
        <path d={icon.path} />
      </svg>
    </span>
  );
}

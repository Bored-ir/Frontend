import type { ReactNode } from 'react';

type LandingPoint = {
  title: string;
  body: string;
};

export function LandingSectionCopy({
  eyebrow,
  title,
  titleId,
  body,
  points,
  actions,
  className,
}: {
  eyebrow: string;
  title: string;
  titleId: string;
  body: string;
  points?: LandingPoint[];
  actions?: ReactNode;
  className?: string;
}) {
  return (
    <div className={className ? `landing-section-copy ${className}` : 'landing-section-copy'}>
      <p className="landing-hero-eyebrow">{eyebrow}</p>
      <h2 id={titleId}>{title}</h2>
      <p className="landing-lead">{body}</p>
      {points && points.length > 0 ? (
        <ul className="landing-points">
          {points.map((point) => (
            <li key={point.title}>
              <strong>{point.title}</strong>
              <span>{point.body}</span>
            </li>
          ))}
        </ul>
      ) : null}
      {actions}
    </div>
  );
}

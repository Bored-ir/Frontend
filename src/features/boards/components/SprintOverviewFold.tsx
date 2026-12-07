import type { ReactNode } from 'react';

export function SprintOverviewFold({
  collapsed,
  className,
  children,
}: {
  collapsed: boolean;
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={`sprint-overview-fold ${className}`} inert={collapsed}>
      <div className="sprint-overview-fold-content">{children}</div>
    </div>
  );
}

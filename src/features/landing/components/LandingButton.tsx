import type { ReactNode } from 'react';

import { cn } from '../../../shared/lib/cn';

type LandingButtonProps = {
  href: string;
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'ghost';
  className?: string;
};

export function LandingButton({
  href,
  children,
  variant = 'primary',
  className,
}: LandingButtonProps) {
  return (
    <a
      className={cn(
        'landing-button',
        variant === 'secondary' && 'landing-button-secondary',
        variant === 'ghost' && 'landing-button-ghost',
        className,
      )}
      href={href}
    >
      {children}
    </a>
  );
}

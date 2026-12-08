import type { Language } from '../../../../shared/config/locale';
import { cn } from '../../../../shared/lib/cn';
import { KarBoardMark } from '../../../../shared/ui/primitives/KarBoardMark';
import { authCopy } from '../../lib/auth-copy';

type KarBoardLogoProps = {
  className?: string;
  language?: Language;
};

export function KarBoardLogo({ className, language = 'en' }: KarBoardLogoProps) {
  const brandName = authCopy(language).brandName;

  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <KarBoardMark />
      <span className="text-lg font-bold tracking-tight text-text">{brandName}</span>
    </div>
  );
}

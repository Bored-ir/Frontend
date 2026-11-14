import { glassPanelClass } from '../../../shared/ui/glass';
import { Button } from '../../../shared/ui/primitives/Button';
import { LockIcon } from '../../../shared/ui/primitives/icons';
import { useProfileText } from './profile-language';

type AccountSecurityCardProps = {
  onChangePassword: () => void;
};

export function AccountSecurityCard({ onChangePassword }: AccountSecurityCardProps) {
  const t = useProfileText();
  return (
    <section
      className={`${glassPanelClass} divide-y divide-glass-border rounded-glass px-4 sm:px-5`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="min-w-0">
          <h3 className="text-[0.8125rem] font-semibold text-text sm:text-sm">{t('Password')}</h3>

          <p className="mt-0.5 text-xs leading-5 text-text-muted">
            {t('Update your password to keep your account secure.')}
          </p>
        </div>

        <Button
          variant="soft"
          surface="glass"
          size="sm"
          leadingIcon={<LockIcon className="size-3" />}
          onClick={onChangePassword}
        >
          {t('Change Password')}
        </Button>
      </div>
    </section>
  );
}

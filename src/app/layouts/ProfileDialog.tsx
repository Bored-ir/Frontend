import { tr, type Language } from '../../shared/config/locale';
import type { AccountIdentity } from '../../shared/ui/navigation/header-types';
import { Avatar } from '../../shared/ui/primitives/Avatar';
import { Modal } from '../../shared/ui/overlays/Modal';
import { useProfile } from '../../features/profile/profile';
import { CatalogState } from '../../features/catalog/catalog';
export function ProfileDialog({
  open,
  onClose,
  language,
  identity,
}: {
  open: boolean;
  onClose: () => void;
  language: Language;
  identity: AccountIdentity;
}) {
  const profile = useProfile();
  const copy = (en: string, fa: string) => tr(language, en, fa);
  return (
    <Modal open={open} onClose={onClose} title={copy('Your profile', 'پروفایل شما')} size="small">
      <CatalogState
        language={language}
        pending={profile.isPending}
        error={profile.error}
        onRetry={() => {
          void profile.refetch();
        }}
      />
      {profile.data && !profile.error && (
        <div className="flex items-start gap-3">
          <Avatar
            name={identity.name}
            {...(identity.avatarSrc ? { src: identity.avatarSrc } : {})}
            size="lg"
            aria-hidden="true"
          />
          <dl className="min-w-0 space-y-3 text-sm wrap-anywhere">
            <div>
              <dt className="text-xs text-text-muted">{copy('Name', 'نام')}</dt>
              <dd>
                <bdi>{identity.name}</bdi>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">{copy('Phone', 'شماره تلفن')}</dt>
              <dd>
                <bdi>{profile.data.user_phone_number}</bdi>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-text-muted">{copy('Bio', 'دربارهٔ شما')}</dt>
              <dd>{profile.data.bio || '—'}</dd>
            </div>
          </dl>
        </div>
      )}
    </Modal>
  );
}

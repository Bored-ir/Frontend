import { tr, type Language } from '../../shared/config/locale';
import { Modal } from '../../shared/ui/overlays/Modal';
import { useProfile } from '../../features/profile/profile';
import { CatalogState } from '../../features/catalog/catalog';
export function ProfileDialog({
  open,
  onClose,
  language,
}: {
  open: boolean;
  onClose: () => void;
  language: Language;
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
        <dl className="space-y-3 text-sm">
          <div>
            <dt className="text-xs text-text-muted">{copy('Name', 'نام')}</dt>
            <dd>
              <bdi>{profile.data.display_name || profile.data.user_display_name}</bdi>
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
      )}
    </Modal>
  );
}

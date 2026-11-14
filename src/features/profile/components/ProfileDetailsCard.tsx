import type { ReactNode } from 'react';

import { glassPanelClass } from '../../../shared/ui/glass';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { ArrowRightIcon, PaperclipIcon } from '../../../shared/ui/primitives/icons';
import type { UserProfile } from '../types/profile';
import { useProfileText } from './profile-language';

type ProfileDetailsCardProps = {
  profile: UserProfile;
};

type DetailRowProps = {
  label: string;
  children: ReactNode;
  className?: string;
};

function DetailRow({ label, children, className }: DetailRowProps) {
  return (
    <div className={className}>
      <p className="mb-1 text-[0.625rem] font-semibold uppercase tracking-[0.08em] text-text-muted sm:text-[0.6875rem]">
        {label}
      </p>

      <div className="text-[0.8125rem] leading-5 text-text sm:text-sm sm:leading-6">{children}</div>
    </div>
  );
}

export function ProfileDetailsCard({ profile }: ProfileDetailsCardProps) {
  const t = useProfileText();
  return (
    <div className={`${glassPanelClass} divide-y divide-glass-border rounded-glass px-4 sm:px-5`}>
      <DetailRow label={t('Bio')} className="py-2.5">
        <p className="max-w-5xl">{profile.bio}</p>
      </DetailRow>

      <DetailRow label={t('Skills')} className="py-2">
        <p>{profile.skills.length ? profile.skills.join(', ') : t('No skills added yet')}</p>
      </DetailRow>

      <DetailRow label={t('Member Since')} className="py-2">
        <p className="font-semibold">{profile.memberSince}</p>
      </DetailRow>

      <DetailRow label={t('Phone Number')} className="py-2">
        <p className="font-semibold" dir="ltr">
          {profile.phoneNumber}
        </p>
      </DetailRow>

      <DetailRow label={t('Resume')} className="py-2">
        {profile.resume ? (
          <div className="flex min-h-[50px] flex-wrap items-center justify-between gap-2 rounded-xl border border-glass-border bg-glass-field/80 p-2 sm:px-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-primary">
                <PaperclipIcon className="size-4" />
              </span>

              <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                <span className="break-all text-[0.8125rem] font-semibold sm:text-sm">
                  {profile.resume.fileName}
                </span>

                {profile.resume.uploaded ? (
                  <Badge tone="primary" className="h-5 rounded px-2 text-[0.625rem]">
                    {t('Uploaded')}
                  </Badge>
                ) : null}
              </div>
            </div>

            {profile.resume.downloadUrl ? (
              <a
                href={profile.resume.downloadUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-primary hover:underline sm:text-sm"
              >
                {t('View Resume')}
                <ArrowRightIcon className="size-3" />
              </a>
            ) : (
              <span className="text-xs text-text-muted">{t('Preview unavailable')}</span>
            )}
          </div>
        ) : (
          <p className="text-text-muted">{t('No resume uploaded')}</p>
        )}
      </DetailRow>
    </div>
  );
}

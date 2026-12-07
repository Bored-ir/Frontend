import type { ReactNode } from 'react';

import { glassPanelClass } from '../../../shared/ui/glass';
import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { PaperclipIcon } from '../../../shared/ui/primitives/icons';
import { useProfileFile } from '../profile';
import type { UserProfile } from '../types/profile';
import { useProfileLanguage, useProfileText } from './profile-language';

type ProfileDetailsCardProps = {
  profile: UserProfile;
  authenticatedFiles?: boolean;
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

export function ProfileDetailsCard({
  profile,
  authenticatedFiles = false,
}: ProfileDetailsCardProps) {
  const t = useProfileText();
  const language = useProfileLanguage();
  const memberSinceParts = profile.memberSince
    ? new Intl.DateTimeFormat(language === 'fa' ? 'fa-IR-u-ca-persian' : 'en-US', {
        month: 'long',
        year: 'numeric',
      }).formatToParts(new Date(profile.memberSince))
    : [];
  const memberSinceMonth = memberSinceParts.find((part) => part.type === 'month')?.value ?? '';
  const memberSinceYear = memberSinceParts.find((part) => part.type === 'year')?.value ?? '';
  const phoneNumber =
    language === 'fa'
      ? profile.phoneNumber.replace(/[0-9]/g, (digit) =>
          String.fromCharCode(digit.charCodeAt(0) + 1728),
        )
      : profile.phoneNumber;
  const resumeFile = useProfileFile(authenticatedFiles ? profile.resume?.downloadUrl : undefined);
  return (
    <div className={`${glassPanelClass} divide-y divide-glass-border rounded-glass px-4 sm:px-5`}>
      <DetailRow label={t('Bio')} className="py-2.5">
        <p className="max-w-5xl">{profile.bio}</p>
      </DetailRow>

      <DetailRow label={t('Skills')} className="py-2">
        <p>{profile.skills.length ? profile.skills.join(', ') : t('No skills added yet')}</p>
      </DetailRow>

      <DetailRow label={t('Member Since')} className="py-2">
        <p className="font-semibold">
          <span dir="ltr">
            {memberSinceMonth} {memberSinceYear}
          </span>
        </p>
      </DetailRow>

      {profile.phoneNumber ? (
        <DetailRow label={t('Phone Number')} className="py-2">
          <p className="font-semibold" dir={language === 'fa' ? 'rtl' : 'ltr'}>
            {phoneNumber}
          </p>
        </DetailRow>
      ) : null}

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

            {profile.resume.downloadUrl && authenticatedFiles && resumeFile.error ? (
              <div className="flex flex-wrap items-center gap-2 text-xs text-danger-foreground">
                <span role="alert">
                  {t('Unable to load resume')}: {resumeFile.error.message}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  surface="glass"
                  onClick={() => void resumeFile.refetch()}
                >
                  {t('Try again')}
                </Button>
              </div>
            ) : profile.resume.downloadUrl && authenticatedFiles && resumeFile.fileUrl ? (
              <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
                <a
                  href={resumeFile.fileUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline sm:text-sm"
                >
                  {t('View Resume')}
                </a>
                <a
                  href={resumeFile.fileUrl}
                  download={profile.resume.fileName}
                  className="text-xs font-semibold text-primary hover:underline sm:text-sm"
                >
                  {t('Download Resume')}
                </a>
              </div>
            ) : profile.resume.downloadUrl && !authenticatedFiles ? (
              <div className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1">
                <a
                  href={profile.resume.downloadUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline sm:text-sm"
                >
                  {t('View Resume')}
                </a>
                <a
                  href={profile.resume.downloadUrl}
                  download={profile.resume.fileName}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-semibold text-primary hover:underline sm:text-sm"
                >
                  {t('Download Resume')}
                </a>
              </div>
            ) : authenticatedFiles && profile.resume.downloadUrl ? (
              <span className="text-xs text-text-muted" role="status">
                {t('Loading resume…')}
              </span>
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

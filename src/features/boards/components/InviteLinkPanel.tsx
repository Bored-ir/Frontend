import { useRef, useState } from 'react';
import { ApiError } from '../../../shared/api/http';
import { getSession } from '../../../shared/api/session';
import { formatTimestamp, tr, type Language } from '../../../shared/config/locale';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { Button } from '../../../shared/ui/primitives/Button';
import { createInviteLink, InvitationOriginError } from '../api/invite-links';

function generationError(error: unknown, language: Language) {
  if (error instanceof InvitationOriginError)
    return tr(
      language,
      'The link points to a different site. Ask an administrator to check the frontend URL.',
      'نشانی لینک با این سایت مطابقت ندارد. از مدیر بخواهید نشانی سایت را بررسی کند.',
    );
  if (error instanceof ApiError) {
    if (error.kind === 'invalid-response')
      return tr(
        language,
        'The server returned an invalid invitation.',
        'پاسخ سرور برای دعوت‌نامه معتبر نیست.',
      );
    if (error.status === 403)
      return tr(
        language,
        'You cannot invite people to this board.',
        'اجازه دعوت به این برد را ندارید.',
      );
    if (error.status === 404) return tr(language, 'Board not found.', 'برد پیدا نشد.');
  }
  return tr(
    language,
    'Could not create the link. Please try again.',
    'ساخت لینک ممکن نبود. دوباره تلاش کنید.',
  );
}

type Props = {
  active: boolean;
  boardId: number;
  language: Language;
  generating: boolean;
  setGenerating: (busy: boolean) => void;
};

export function InviteLinkPanel({ active, boardId, language, generating, setGenerating }: Props) {
  const [link, setLink] = useState<Awaited<ReturnType<typeof createInviteLink>>>();
  const [error, setError] = useState<string>();
  const [copyStatus, setCopyStatus] = useState<'copied' | 'manual'>();
  const field = useRef<HTMLTextAreaElement>(null);
  const pending = useRef(false);

  async function generate() {
    if (pending.current) return;
    const { revision } = getSession();
    pending.current = true;
    setGenerating(true);
    setError(undefined);
    setCopyStatus(undefined);
    try {
      const next = await createInviteLink(boardId);
      if (getSession().revision === revision) setLink(next);
    } catch (error) {
      if (getSession().revision === revision) setError(generationError(error, language));
    } finally {
      pending.current = false;
      setGenerating(false);
    }
  }

  async function copy(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopyStatus('copied');
    } catch {
      field.current?.focus();
      field.current?.select();
      setCopyStatus('manual');
    }
  }
  if (!active) return null;
  return (
    <div className="space-y-4 text-sm leading-6 text-text">
      <p>
        {tr(
          language,
          'Share this link with one person. They’ll join as an observer. The link expires after seven days.',
          'این لینک را برای یک نفر بفرستید تا به‌عنوان ناظر به برد بپیوندد. لینک پس از هفت روز منقضی می‌شود.',
        )}
      </p>
      {error && <InlineAlert title={error} tone="error" surface="glass" announcement="assertive" />}
      {link && (
        <>
          <textarea
            ref={field}
            readOnly
            dir="ltr"
            rows={3}
            aria-label={tr(language, 'Invitation URL', 'نشانی دعوت')}
            value={link.url}
            onFocus={(e) => e.currentTarget.select()}
            className="block w-full resize-none rounded-control border border-glass-border bg-glass-field p-3 text-left font-mono text-sm break-all focus-visible:shadow-focus"
          />
          <p className="text-text-muted">
            {tr(language, 'Expires', 'انقضا')}{' '}
            <time dateTime={link.expires_at}>{formatTimestamp(link.expires_at, language)}</time>
          </p>
          <Button className="w-full" disabled={generating} onClick={() => void copy(link.url)}>
            {tr(language, 'Copy link', 'کپی لینک')}
          </Button>
          <div role="status" className="text-center empty:hidden">
            {copyStatus === 'copied' && tr(language, 'Link copied', 'لینک کپی شد')}
            {copyStatus === 'manual' &&
              tr(
                language,
                'Clipboard unavailable. Copy the selected link manually.',
                'کپی خودکار ممکن نیست. لینک انتخاب‌شده را دستی کپی کنید.',
              )}
          </div>
        </>
      )}
      <Button
        className="w-full"
        loading={generating}
        variant={link ? 'ghost' : 'primary'}
        onClick={() => void generate()}
      >
        {generating
          ? tr(language, 'Creating link…', 'در حال ساخت لینک…')
          : link
            ? tr(language, 'Create another link', 'ساخت لینک دیگر')
            : tr(language, 'Create invite link', 'ساخت لینک دعوت')}
      </Button>
    </div>
  );
}

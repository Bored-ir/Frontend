import { InviteLinkPanel } from './InviteLinkPanel';
import { useMutation } from '@tanstack/react-query';
import { useId, useRef, useState, type FormEvent } from 'react';
import { ApiError } from '../../../shared/api/http';
import { getSession } from '../../../shared/api/session';
import { tr, type Language } from '../../../shared/config/locale';
import { InlineAlert } from '../../../shared/ui/feedback/InlineAlert';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { PhoneInput } from '../../../shared/ui/primitives/Input';
import { boardApi } from '../api/board-api';
import { invitationPhoneSchema } from '../api/board-schemas';

function invalidPhone(language: Language) {
  return tr(
    language,
    'Enter an 11-digit phone number starting with 09.',
    'شماره تلفن ۱۱ رقمی وارد کنید که با 09 شروع شود.',
  );
}

function sendError(error: unknown, language: Language) {
  switch (error instanceof ApiError ? error.status : undefined) {
    case 403:
      return tr(
        language,
        'You cannot invite people to this board.',
        'اجازه دعوت به این برد را ندارید.',
      );
    case 404:
      return tr(
        language,
        'The board or an account with this phone number could not be found.',
        'برد یا حسابی با این شماره تلفن پیدا نشد.',
      );
    case 409:
      return tr(
        language,
        'This person is already a member or has already been invited.',
        'این فرد عضو برد است یا قبلاً دعوت شده است.',
      );
    default:
      return tr(
        language,
        'Could not send the invitation. Please try again.',
        'ارسال دعوت‌نامه ممکن نبود. دوباره تلاش کنید.',
      );
  }
}

export function InviteToBoardDialog({
  boardId,
  language,
  onClose,
}: {
  boardId: number;
  language: Language;
  onClose: () => void;
}) {
  const [method, setMethod] = useState<'phone' | 'link'>('phone');
  const [generating, setGenerating] = useState(false);
  const formId = useId();
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [requestError, setRequestError] = useState<string>();
  const submitting = useRef(false);
  const { isPending, mutateAsync } = useMutation({
    mutationFn: (number: string) => boardApi.invite(boardId, number),
  });

  function close() {
    if (!generating && !submitting.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!invitationPhoneSchema.safeParse(phone).success) {
      setPhoneError(invalidPhone(language));
      return;
    }
    const { revision } = getSession();
    submitting.current = true;
    setPhoneError(undefined);
    setRequestError(undefined);
    try {
      await mutateAsync(phone);
      if (getSession().revision !== revision) return;
      toast.push({ title: tr(language, 'Invitation sent', 'دعوت‌نامه ارسال شد'), tone: 'success' });
      onClose();
    } catch (error) {
      if (getSession().revision !== revision) return;
      if (error instanceof ApiError && error.status === 400) {
        setPhoneError(invalidPhone(language));
      } else {
        setRequestError(sendError(error, language));
      }
    } finally {
      submitting.current = false;
    }
  }

  return (
    <Modal
      open
      title={tr(language, 'Invite to board', 'دعوت به برد')}
      closeLabel={tr(language, 'Close dialog', 'بستن پنجره')}
      size="small"
      surface="glass"
      onClose={close}
      footer={
        method === 'phone' && (
          <>
            <Button disabled={isPending} variant="ghost" onClick={close}>
              {tr(language, 'Cancel', 'انصراف')}
            </Button>
            <Button disabled={isPending} type="submit" form={formId}>
              {isPending
                ? tr(language, 'Sending…', 'در حال ارسال…')
                : tr(language, 'Send invitation', 'ارسال دعوت‌نامه')}
            </Button>
          </>
        )
      }
    >
      <div
        role="group"
        aria-label={tr(language, 'Invitation method', 'روش دعوت')}
        className="mb-4 grid grid-cols-2 gap-1 rounded-control bg-surface-2 p-1"
      >
        {(['phone', 'link'] as const).map((option) => (
          <Button
            key={option}
            size="sm"
            className="min-h-10 px-1"
            variant={method === option ? 'primary' : 'ghost'}
            aria-pressed={method === option}
            disabled={isPending || generating}
            onClick={() => setMethod(option)}
          >
            {option === 'phone'
              ? tr(language, 'By phone', 'با شماره تلفن')
              : tr(language, 'Invite link', 'لینک دعوت')}
          </Button>
        ))}
      </div>
      <InviteLinkPanel
        active={method === 'link'}
        boardId={boardId}
        language={language}
        generating={generating}
        setGenerating={setGenerating}
      />
      {method === 'phone' && (
        <form id={formId} className="space-y-3" noValidate onSubmit={(event) => void submit(event)}>
          <PhoneInput
            label={tr(language, 'Phone number', 'شماره تلفن')}
            hint={tr(
              language,
              'Use the phone number registered to their KarBoard account.',
              'شماره تلفن ثبت‌شده در حساب کاربورد فرد را وارد کنید.',
            )}
            required
            placeholder="09123456789"
            autoComplete="off"
            dir="ltr"
            surface="glass"
            disabled={isPending}
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value);
              setPhoneError(undefined);
              setRequestError(undefined);
            }}
            {...(phoneError ? { error: phoneError } : {})}
          />
          <span aria-live="polite" className="sr-only">
            {phoneError}
          </span>
          {requestError && (
            <InlineAlert
              title={requestError}
              tone="error"
              surface="glass"
              announcement="assertive"
            />
          )}
        </form>
      )}
    </Modal>
  );
}

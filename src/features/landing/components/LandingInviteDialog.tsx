import { useId, useRef, useState, type FormEvent } from 'react';
import { tr, type Language } from '../../../shared/config/locale';
import { useToast } from '../../../shared/ui/feedback/toast-context';
import { Modal } from '../../../shared/ui/overlays/Modal';
import { Button } from '../../../shared/ui/primitives/Button';
import { PhoneInput } from '../../../shared/ui/primitives/Input';
import { invitationPhoneSchema } from '../../boards/api/board-schemas';

function invalidPhone(language: Language) {
  return tr(
    language,
    'Enter an 11-digit phone number starting with 09.',
    'شماره تلفن ۱۱ رقمی وارد کنید که با 09 شروع شود.',
  );
}

export function LandingInviteDialog({
  language,
  onClose,
}: {
  language: Language;
  onClose: () => void;
}) {
  const formId = useId();
  const toast = useToast();
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const [isPending, setIsPending] = useState(false);
  const submitting = useRef(false);

  function close() {
    if (!submitting.current) onClose();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    if (!invitationPhoneSchema.safeParse(phone).success) {
      setPhoneError(invalidPhone(language));
      return;
    }
    submitting.current = true;
    setPhoneError(undefined);
    setIsPending(true);
    try {
      toast.push({ title: tr(language, 'Invitation sent', 'دعوت‌نامه ارسال شد'), tone: 'success' });
      onClose();
    } finally {
      submitting.current = false;
      setIsPending(false);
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
      }
    >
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
          }}
          {...(phoneError ? { error: phoneError } : {})}
        />
        <span aria-live="polite" className="sr-only">
          {phoneError}
        </span>
      </form>
    </Modal>
  );
}

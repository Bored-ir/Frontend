import { Modal, type ModalProps } from './Modal';

/** Shares the modal's focus, dismissal and nested-popup contract. */
export function SidePanel(props: Omit<ModalProps, 'placement' | 'size'>) {
  return <Modal {...props} size="standard" placement="end" />;
}

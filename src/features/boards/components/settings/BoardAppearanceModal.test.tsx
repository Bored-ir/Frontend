import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { BoardAppearanceModal } from './BoardAppearanceModal';

afterEach(() => {
  vi.restoreAllMocks();
});

function renderModal({
  selected = { preset: 'default' as const },
  onSelect = vi.fn(() => true),
  onUpload,
  onRemoveCustom,
  onClose = vi.fn(),
  canManageBackground = true,
}: {
  selected?: { preset: 'default' | `bg-${number}`; customImage?: string };
  onSelect?: () => boolean | void | Promise<boolean | void>;
  onUpload?: (file: File) => Promise<void>;
  onRemoveCustom?: () => Promise<void>;
  onClose?: () => void;
  canManageBackground?: boolean;
} = {}) {
  render(
    <BoardAppearanceModal
      language="en"
      selected={selected}
      onSelect={onSelect}
      {...(onUpload ? { onUpload } : {})}
      {...(onRemoveCustom ? { onRemoveCustom } : {})}
      canManageBackground={canManageBackground}
      onClose={onClose}
    />,
  );
  return { onSelect, onUpload, onRemoveCustom, onClose };
}

test('does not apply a preset until Done', async () => {
  const onSelect = vi.fn(() => true);
  const onClose = vi.fn();
  renderModal({ onSelect, onClose });

  fireEvent.click(screen.getByRole('radio', { name: 'Background 1' }));
  expect(onSelect).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  await waitFor(() => {
    expect(onSelect).toHaveBeenCalledExactlyOnceWith({ preset: 'bg-1' });
  });
  expect(onClose).toHaveBeenCalled();
});

test('closing without Done discards the selection', () => {
  const onSelect = vi.fn(() => true);
  const onClose = vi.fn();
  renderModal({ onSelect, onClose });

  fireEvent.click(screen.getByRole('radio', { name: 'Background 1' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));

  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
});

test('does not upload a custom picture until Done', async () => {
  const onSelect = vi.fn(() => true);
  const onUpload = vi.fn(async () => {});
  const onClose = vi.fn();
  renderModal({ onSelect, onUpload, onClose });

  const file = new File([new Uint8Array([1, 2, 3])], 'cover.png', { type: 'image/png' });
  fireEvent.change(screen.getByLabelText('Upload background picture'), {
    target: { files: [file] },
  });
  expect(onUpload).not.toHaveBeenCalled();
  expect(onSelect).not.toHaveBeenCalled();
  expect(screen.getByText('Picture selected')).toBeVisible();

  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  await waitFor(() => {
    expect(onUpload).toHaveBeenCalledExactlyOnceWith(file);
  });
  expect(onSelect).not.toHaveBeenCalled();
  expect(onClose).toHaveBeenCalled();
});

test('Done with no changes only closes', async () => {
  const onSelect = vi.fn(() => true);
  const onClose = vi.fn();
  renderModal({ onSelect, onClose });

  fireEvent.click(screen.getByRole('button', { name: 'Done' }));
  await waitFor(() => {
    expect(onClose).toHaveBeenCalled();
  });
  expect(onSelect).not.toHaveBeenCalled();
});

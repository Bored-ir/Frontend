import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { Modal } from './Modal';

test('closes on Escape via onClose', () => {
  const onClose = vi.fn();

  render(
    <Modal open title="Create Project" onClose={onClose}>
      <button type="button">Inside</button>
    </Modal>,
  );

  const dialog = screen.getByRole('dialog', { name: 'Create Project' });
  expect(dialog).toBeVisible();
  fireEvent.keyDown(dialog, { key: 'Escape' });
  expect(onClose).toHaveBeenCalledTimes(1);
});

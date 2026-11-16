import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { SidePanel } from './SidePanel';

test('docked panels leave the board interactive and become inert when closed', () => {
  const close = vi.fn();
  const { rerender } = render(
    <>
      <button>Board action</button>
      <SidePanel presentation="docked" open title="Task details" onClose={close}>
        Selected task
      </SidePanel>
    </>,
  );
  const panel = screen.getByRole('complementary', { name: 'Task details' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Board action' })).toBeEnabled();
  fireEvent.keyDown(panel, { key: 'Escape' });
  expect(close).toHaveBeenCalledOnce();
  rerender(
    <SidePanel presentation="docked" open={false} title="Task details" onClose={close}>
      Selected task
    </SidePanel>,
  );
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument();
  expect(document.querySelector('.docked-side-panel')).toHaveAttribute('inert');
});

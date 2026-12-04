import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { mockProfile } from '../api/mock-profile';
import type { ProfileEditValues } from '../types/profile';

import { EditProfileModal } from './EditProfileModal';

function renderModal(onSave: (values: ProfileEditValues) => Promise<void>, profile = mockProfile) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={client}>
      <EditProfileModal profile={profile} onClose={vi.fn()} onSave={onSave} />
    </QueryClientProvider>,
  );
}

test('profile editor adds and removes skill tags, then submits them as a string', () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  renderModal(onSave);

  fireEvent.click(screen.getByRole('button', { name: 'Skills' }));
  fireEvent.click(screen.getByRole('option', { name: 'TypeScript' }));
  expect(screen.getByText('TypeScript')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Remove React' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      skills: 'Python, UI/UX Design, SQL, Git, TypeScript',
    }),
  );
});

test('keeps the editor open with entered values when saving fails', async () => {
  const onSave = vi.fn().mockRejectedValue(new Error('Invalid profile data.'));
  renderModal(onSave);

  const nameInput = screen.getByRole('textbox', { name: 'Full Name' });
  fireEvent.change(nameInput, { target: { value: 'New name' } });
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Invalid profile data.');
  expect(screen.getByRole('dialog')).toBeInTheDocument();
  expect(nameInput).toHaveValue('New name');
});

test('submits saved photo and resume removal choices and allows restoring them', () => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  renderModal(onSave, {
    ...mockProfile,
    avatarUrl: 'https://api.example.test/avatar.png',
  });

  fireEvent.click(screen.getByRole('button', { name: 'Remove Photo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  expect(screen.getByText('No resume attached')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Save Changes' })).toBeEnabled();
  fireEvent.click(screen.getByRole('button', { name: 'Restore Photo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Restore' }));
  expect(screen.getByText('Alex_Morgan_Resume.pdf')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'Remove Photo' }));
  fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
  fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));

  expect(onSave).toHaveBeenCalledWith(
    expect.objectContaining({
      resumeFile: null,
      avatarFile: null,
      avatarRemoved: true,
      resumeRemoved: true,
    }),
  );
});

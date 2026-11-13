import { fireEvent, render, screen } from '@testing-library/react';
import { expect, test, vi } from 'vitest';

import { mockProfile } from '../api/mock-profile';

import { EditProfileModal } from './EditProfileModal';

test('profile editor adds and removes skill tags, then submits them as a string', () => {
  const onSave = vi.fn();
  render(<EditProfileModal profile={mockProfile} onClose={vi.fn()} onSave={onSave} />);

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

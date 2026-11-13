import { render, screen, within } from '@testing-library/react';
import { expect, test } from 'vitest';

import { App } from './App';

test('renders the UI kit showcase for peer review', () => {
  window.history.pushState({}, '', '/ui-kit');
  render(<App />);

  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: 'UI kit showcase' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '2. Buttons and variants' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '3. Form components' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeVisible();
});

test('renders the other user profile and shared boards route', () => {
  window.history.pushState({}, '', '/users/jordan-lee');
  render(<App />);

  expect(screen.getByRole('heading', { level: 1, name: 'Jordan Lee' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Shared Boards' })).toBeVisible();
  expect(screen.getByText('Software Engineering')).toBeVisible();
  expect(screen.getByText('Sprint 4')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Edit Profile' })).not.toBeInTheDocument();
});

test('renders the current profile through the shared profile layout', () => {
  window.history.pushState({}, '', '/profile');
  render(<App />);

  expect(screen.getByRole('heading', { level: 1, name: 'Alex Morgan' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Edit Profile' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Account & Security' })).toBeVisible();
  expect(screen.getByText('KarBoard')).toBeVisible();
});

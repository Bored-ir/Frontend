import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';

import { App } from './App';

beforeEach(() => {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media === '(prefers-reduced-motion: reduce)',
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
});
afterEach(() => vi.unstubAllGlobals());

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

test('renders the login page at /login', () => {
  window.history.pushState({}, '', '/login');
  render(<App />);

  expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeVisible();
  expect(screen.getByLabelText('PHONE NUMBER')).toBeVisible();
  expect(screen.getByLabelText('PASSWORD')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Log in' })).toBeVisible();
  expect(screen.getByRole('link', { name: /Create an account/i })).toHaveAttribute(
    'href',
    '/signup',
  );
  expect(
    screen.getByRole('button', { name: /Switch to dark mode|Switch to light mode/i }),
  ).toBeVisible();
});

test('renders the signup page at /signup', () => {
  window.history.pushState({}, '', '/signup');
  render(<App />);

  expect(screen.getByRole('heading', { name: 'Create your account' })).toBeVisible();
  expect(screen.getByRole('heading', { name: /Get started with/i })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  expect(
    screen.getByRole('button', { name: /Switch to dark mode|Switch to light mode/i }),
  ).toBeVisible();
});

test('renders the reset password page at /reset-password', () => {
  window.history.pushState({}, '', '/reset-password');
  render(<App />);

  expect(screen.getByRole('heading', { name: 'Reset your password' })).toBeVisible();
  expect(screen.getByRole('heading', { name: /Recover access/i })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Reset password' })).toBeVisible();
  expect(screen.getByRole('link', { name: /Return to KarBoard Login/i })).toHaveAttribute(
    'href',
    '/login',
  );
  expect(
    screen.getByRole('button', { name: /Switch to dark mode|Switch to light mode/i }),
  ).toBeVisible();
});

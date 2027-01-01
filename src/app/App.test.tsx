import { render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, expect, test, vi } from 'vitest';

import { ApiProvider } from './providers/ApiProvider';
import { clearSession, establishSession } from '../shared/api/session';
import { App } from './App';
import { ToastProvider } from '../shared/ui/feedback/Toast';

function renderApp() {
  return render(
    <ApiProvider>
      <ToastProvider>
        <App />
      </ToastProvider>
    </ApiProvider>,
  );
}

beforeAll(async () => {
  // Transform the lazy route modules in setup so first render only waits for their cached import.
  await Promise.all([
    import('./pages/UiKitDemoPage'),
    import('./pages/GlassKitDemoPage'),
    import('./pages/header-preview/HeaderPreviewPage'),
    import('./pages/sidebar-preview/SidebarPreviewPage'),
    import('./pages/InvitationPage'),
    import('./pages/DemoCatalogPage'),
    import('../features/landing/LandingPage'),
    import('../features/auth/components/signup/SignupPage'),
    import('../features/auth/components/reset-password/ResetPasswordPage'),
    import('../features/retrospectives/dev/RetrospectivePreview'),
    import('../features/burndown/dev/BurndownPreview'),
    import('./layouts/CatalogApp'),
    import('../features/profile/components/ProfilePage'),
    import('../features/profile/components/OtherUserProfilePage'),
  ]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  clearSession();
  window.history.replaceState({}, '', '/');
});

function renderAuthenticatedProfileApp(pathname: string, response: unknown) {
  establishSession('synthetic-access');
  window.history.pushState({}, '', pathname);
  vi.stubGlobal(
    'fetch',
    vi.fn<typeof globalThis.fetch>(async () => Response.json(response)),
  );

  render(
    <ApiProvider>
      <App />
    </ApiProvider>,
  );
}

test('renders the internal UI kit showcase in development', async () => {
  window.history.pushState({}, '', '/ui-kit');
  renderApp();

  expect(screen.getByRole('status')).toHaveTextContent('Loading KarBoard…');
  await screen.findByRole('heading', { level: 1, name: 'UI kit showcase' }, { timeout: 4_000 });
  const main = screen.getByRole('main');
  expect(within(main).getByRole('heading', { level: 1, name: 'UI kit showcase' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '2. Buttons and variants' })).toBeVisible();
  expect(within(main).getByRole('heading', { name: '3. Form components' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Dark mode' })).toBeVisible();
});

test('renders a shared member profile and API-provided shared boards', async () => {
  renderAuthenticatedProfileApp('/users/42', {
    profile: {
      display_name: 'API Member',
      user_display_name: 'API Member',
      member_since: '2026-11-25T20:40:24.364Z',
      avatar: null,
      bio: 'A member loaded from the API.',
      skills: 'React',
      resume: null,
    },
    shared_boards: [{ id: 8, name: 'API Shared Board', icon_id: 2, current_sprint_number: 6 }],
  });

  expect(await screen.findByRole('heading', { level: 1, name: 'API Member' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Shared Boards' })).toBeVisible();
  expect(screen.getByText('API Shared Board')).toBeVisible();
  expect(screen.getByText('Sprint 6')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Edit Profile' })).not.toBeInTheDocument();
});

test('renders the current profile from the API through the shared profile layout', async () => {
  renderAuthenticatedProfileApp('/profile', {
    display_name: 'API Current User',
    user_display_name: 'API Current User',
    user_phone_number: '09123456789',
    member_since: '2026-11-25T20:40:24.364Z',
    avatar: null,
    bio: 'A profile loaded from the API.',
    skills: 'TypeScript',
    resume: null,
    theme: 'theme_1',
    theme_mode: 'light',
  });

  expect(await screen.findByRole('heading', { level: 1, name: 'API Current User' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Edit Profile' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'Account & Security' })).toBeVisible();
  expect(screen.getByText('KarBoard')).toBeVisible();
});

test('renders the public landing page at /', async () => {
  window.history.pushState({}, '', '/');
  renderApp();

  expect(
    await screen.findByRole('heading', { level: 1, name: /Move forward\./ }, { timeout: 4_000 }),
  ).toBeVisible();
  const siteHeader = document.querySelector('.landing-nav');
  if (!(siteHeader instanceof HTMLElement)) throw new Error('Landing header was not found');
  const banner = within(siteHeader);
  expect(banner.getByRole('link', { name: 'Log in' })).toHaveAttribute('href', '/login');
  expect(banner.getByRole('link', { name: 'Sign up' })).toHaveAttribute('href', '/signup');
});

test('renders the sample home page for demo catalog routes', async () => {
  window.history.pushState({}, '', '/home?mode=demo');
  renderApp();

  expect(
    await screen.findByRole('heading', { name: /Good (morning|afternoon|evening), Aria Chen/ }),
  ).toBeVisible();
  expect(screen.getByRole('link', { name: 'My Boards' })).toHaveAttribute(
    'href',
    '/boards?mode=demo',
  );
});

test('renders the login page at /login', () => {
  window.history.pushState({}, '', '/login');
  renderApp();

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

test('renders the signup page at /signup', async () => {
  window.history.pushState({}, '', '/signup');
  renderApp();

  expect(await screen.findByRole('heading', { name: 'Create your account' })).toBeVisible();
  expect(screen.getByRole('heading', { name: /Get started with/i })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Create account' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/login');
  expect(
    screen.getByRole('button', { name: /Switch to dark mode|Switch to light mode/i }),
  ).toBeVisible();
});

test('renders the reset password page at /reset-password', async () => {
  window.history.pushState({}, '', '/reset-password');
  renderApp();

  expect(await screen.findByRole('heading', { name: 'Reset your password' })).toBeVisible();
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

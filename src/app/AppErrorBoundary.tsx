import { Component, createRef, type ReactNode } from 'react';

import { Button } from '../shared/ui/primitives/Button';

type AppErrorBoundaryProps = {
  children: ReactNode;
  locale?: 'en' | 'fa';
};
type AppErrorBoundaryState = { hasError: boolean };

const messages = {
  en: {
    title: 'This page could not be displayed',
    description: 'Try again. If the problem continues, return to the UI kit.',
    retry: 'Try again',
    home: 'Open UI kit',
  },
  fa: {
    title: 'نمایش این صفحه با مشکل روبه‌رو شد',
    description: 'دوباره تلاش کنید. اگر مشکل ادامه داشت، به کتابخانهٔ رابط کاربری برگردید.',
    retry: 'تلاش دوباره',
    home: 'باز کردن کتابخانهٔ رابط کاربری',
  },
};

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };
  private heading = createRef<HTMLHeadingElement>();

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch() {
    this.heading.current?.focus();
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    const locale = this.props.locale ?? 'fa';
    const copy = messages[locale];
    return (
      <main
        lang={locale}
        dir={locale === 'fa' ? 'rtl' : 'ltr'}
        className="mx-auto grid min-h-dvh max-w-lg content-center gap-4 p-6 text-start"
      >
        <h1 ref={this.heading} tabIndex={-1} className="text-xl font-semibold text-text">
          {copy.title}
        </h1>
        <p className="text-sm text-text-muted">{copy.description}</p>
        <div className="flex flex-wrap items-center gap-4">
          <Button onClick={() => this.setState({ hasError: false })}>{copy.retry}</Button>
          <a href="/ui-kit" className="text-sm text-primary-foreground underline">
            {copy.home}
          </a>
        </div>
      </main>
    );
  }
}

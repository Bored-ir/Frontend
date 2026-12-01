// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { uiKitSizes } from '../src/shared/config/ui-kit-sizes';

test('published geometry agrees with the CSS theme at the 16px design root', () => {
  const css = readFileSync(new URL('../src/app/styles/global.css', import.meta.url), 'utf8');
  const pairs: [string, number][] = [
    ['spacing-button-md', uiKitSizes.buttonKitPx],
    ['spacing-button-sm', uiKitSizes.buttonSmPx],
    ['spacing-button-lg', uiKitSizes.buttonLgPx],
    ['spacing-icon-button', uiKitSizes.iconButtonPx],
    ['spacing-field', uiKitSizes.inputKitPx],
    ['spacing-field-auth', uiKitSizes.inputAuthPx],
    ['max-width-field', uiKitSizes.inputWidthPx],
    ['max-width-auth-column', uiKitSizes.authColumnPx],
    ['spacing-field-auth', uiKitSizes.authButtonHeightPx],
    ['spacing-otp-w', uiKitSizes.otpWidthPx],
    ['spacing-otp-h', uiKitSizes.otpHeightPx],
    ['radius-control', uiKitSizes.controlRadiusPx],
    ['radius-card', uiKitSizes.cardRadiusPx],
    ['radius-modal', uiKitSizes.modalRadiusPx],
    ['max-width-modal-sm', uiKitSizes.modalSmallPx],
    ['max-width-modal', uiKitSizes.modalStandardPx],
    ['max-width-modal-lg', uiKitSizes.modalLargePx],
    ['max-width-modal-xl', uiKitSizes.modalXlPx],
    ['min-width-toast', uiKitSizes.toastMinPx],
    ['max-width-toast', uiKitSizes.toastMaxPx],
    ['max-width-task-card', uiKitSizes.taskCardWidthPx],
    ['max-width-showcase', uiKitSizes.showcaseContentPx],
  ];
  for (const [token, expected] of pairs) {
    const match = css.match(new RegExp('--' + token + ': ([0-9.]+)rem;'));
    expect(match, token).not.toBeNull();
    expect(Number(match?.[1]) * 16, token).toBe(expected);
  }
});

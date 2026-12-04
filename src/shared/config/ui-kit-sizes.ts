/**
 * KarBoard Figma-aligned geometry.
 * Auth/input fields: 398×44.
 */
export const uiKitSizes = {
  /** Auth form column / input field width */
  authColumnPx: 398,
  /** Single-line input and auth CTA height */
  authButtonHeightPx: 44,
  /** UI kit button examples (~38px) */
  buttonKitPx: 38,
  buttonSmPx: 32,
  buttonLgPx: 48,
  iconButtonPx: 38,
  /** Single-line input height */
  inputKitPx: 44,
  inputAuthPx: 44,
  /** Single-line input width */
  inputWidthPx: 398,
  otpWidthPx: 40,
  otpHeightPx: 44,
  otpLength: 6,
  controlRadiusPx: 8,
  cardRadiusPx: 12,
  modalRadiusPx: 12,
  modalSmallPx: 400,
  modalStandardPx: 480,
  modalLargePx: 720,
  /** Wide card-details / dossier dialogs */
  modalXlPx: 1024,
  toastMinPx: 240,
  toastMaxPx: 360,
  taskCardWidthPx: 280,
  showcaseContentPx: 1024,
  spacingPx: [4, 8, 12, 16, 24, 32] as const,
} as const;

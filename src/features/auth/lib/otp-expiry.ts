/** Client-side OTP countdown matching the Figma expiry label (5 minutes). */
export const OTP_TTL_SECONDS = 5 * 60;

export function formatOtpExpiry(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = String(Math.floor(clamped / 60)).padStart(2, '0');
  const seconds = String(clamped % 60).padStart(2, '0');
  return `${minutes}:${seconds}`;
}

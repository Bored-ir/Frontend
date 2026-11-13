import { expect, type Locator } from '@playwright/test';

/** Read both boxes in one layout so a resize cannot move the track between samples. */
export async function expectSwitchGeometry(
  toggle: Locator,
  expected: { checked: boolean; direction: 'ltr' | 'rtl' },
) {
  await expect
    .poll(() =>
      toggle.evaluate((track) => {
        const thumb = track.querySelector('span');
        if (!thumb) throw new Error('Switch thumb is missing');
        const trackBox = track.getBoundingClientRect();
        const thumbBox = thumb.getBoundingClientRect();
        const direction = getComputedStyle(track).direction;
        const checked = track.getAttribute('aria-checked') === 'true';
        const leftGap = thumbBox.left - trackBox.left;
        const rightGap = trackBox.right - thumbBox.right;
        const topGap = thumbBox.top - trackBox.top;
        const bottomGap = trackBox.bottom - thumbBox.bottom;
        const atInlineEnd = direction === 'rtl' ? leftGap < rightGap : rightGap < leftGap;
        return {
          checked,
          direction,
          trackSize: { width: trackBox.width, height: trackBox.height },
          thumbSize: { width: thumbBox.width, height: thumbBox.height },
          contained: leftGap >= 0 && rightGap >= 0 && topGap >= 0 && bottomGap >= 0,
          atExpectedSide: checked === atInlineEnd,
          gaps: { left: leftGap, right: rightGap, top: topGap, bottom: bottomGap },
        };
      }),
    )
    .toMatchObject({
      ...expected,
      trackSize: { width: 44, height: 24 },
      thumbSize: { width: 20, height: 20 },
      contained: true,
      atExpectedSide: true,
    });
}

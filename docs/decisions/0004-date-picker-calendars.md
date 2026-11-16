# ADR 0004: Sprint date bounds and Solar Hijri date pickers

- Date: 2026-11-16
- Status: Accepted for the UI kit by the user's request; consuming feature/API integration is separate.

## Context

The existing date picker only built Gregorian months, even with a Persian locale. It did not expose
date limits or use glass surfaces inside the glass gallery. The user requested light/dark glass
styling, a 14-day or arbitrary sprint restriction, and a Persian Solar Hijri version on `feature/ui-kit`.

## Decision

- Extend the shared picker with `calendar="gregory" | "persian"`, inclusive `minDate`/`maxDate`,
  `surface`, `dir` and partial label overrides. Keep the existing Gregorian/solid defaults.
- Expose `PersianDatePicker` and `PersianDatePickerPopover` as thin typed versions sharing the same
  selection, range and accessibility behavior. Default Persian presentation to `fa-IR`, RTL,
  Saturday-first weeks and Persian action labels.
- Use native `Intl.DateTimeFormat` with an explicit calendar and Latin-numbered Persian day parts
  for calendar arithmetic. Subtract the calendar day number to locate each month's first local day;
  adjacent month starts determine its length. This handles Esfand leap days and Nowruz without
  adding or maintaining a second calendar-conversion algorithm or a new package.
- Perform day arithmetic with local `setDate`, not fixed 24-hour durations. All values, bounds and
  callbacks remain local date-only JavaScript Date objects. Ignore boundary times, prevent invalid
  or reversed ranges from enabling dates, and never silently commit a clamped value.
- Disable dates outside the window and navigation to months without selectable days. Clamp all
  keyboard movements to the inclusive window; discard drafts when external dates/calendars/bounds
  change. Clear still commits null. A 14-day window has an end 13 calendar days after its start.
- Reuse the strong glass overlay and glass control tokens, existing theme variants, focus rings,
  selected-day primary fill and opaque blur fallback. No palette or global token changes.
- Add fixed synthetic examples to both UI kit galleries; cover the Gregorian month boundary and a
  custom Persian sprint crossing New Year. No product pages or backend integrations are added.

## Consequences and verification

Modern supported browsers must implement the native Persian Intl calendar. Calendar labels and
numerals use the runtime's locale data; callers can override locale, direction, week start and copy.
`locale="fa-IR"` alone retains Gregorian month arithmetic for compatibility. API date parsing,
serialization and the chosen production feature calendar remain the consuming feature's contract.

Regression tests cover exact inclusive counts, keyboard boundaries, stale drafts, invalid ranges,
single-day windows, Esfand leap years, Nowruz, 31-to-30-day month navigation and popover forwarding.
Browser tests cover both gallery surfaces/themes, Persian RTL arrows, focus restoration, glass
styles, selected/action text contrast, responsive overflow and screenshots. Actual command results
are recorded in [testing evidence](../testing.md).

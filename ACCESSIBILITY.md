# Accessibility Standards (WCAG 2.2 AA) — AgriShare Local

## 1. Semantic HTML5 Landmarks & Navigation
- Single `<header aria-label="Application header">`, `<nav aria-label="Main navigation tabs">` with `role="tablist"` / `role="tab"`, single `<main id="main-content" role="tabpanel">`, distinct `<section aria-label="...">` regions, and `<footer aria-label="Application footer">`.
- Skip-to-content link in `index.html` targeting `#main-content`.

## 2. Twin Representation Rule
Every non-text visual diagram includes an adjacent `.sr-only` structured list conveying identical data:
- `LocalAreaMap.tsx`: `<ul className="sr-only" aria-label="Equipment locations and distances list">` paired with `aria-hidden="true"` SVG map.
- `AvailabilityCalendar.tsx`: `<ul className="sr-only" aria-label="Availability calendar for ...">` paired with `aria-hidden="true"` calendar grid.
- `OwnerPortalWorkspace.tsx`: `<ul className="sr-only" aria-label="Fleet daily rates">` paired with `aria-hidden="true"` SVG bar chart.

## 3. Keyboard, Contrast & Color Independence
- High-contrast `:focus-visible` emerald outline (`2px solid #10b981`) across all controls.
- Status badges pair color with explicit text and icons (`🟢 Available`, `🟡 Conflict`, `🔴 Declined`, `✅ Completed`).
- Form inputs grouped inside `<fieldset>`/`<legend>` with explicit `<label htmlFor="...">` bindings.

## 4. Multilingual & RTL Support
- Selecting Arabic (`ar`) dynamically updates `document.documentElement.dir = 'rtl'` and applies `.font-arabic` (`Noto Sans Arabic`).

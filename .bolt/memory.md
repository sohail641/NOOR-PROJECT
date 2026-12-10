# Project memory

## Product intent & audience

- **NOOR** — a private Islamic practice tracker web app (single-user per account) built with Vite + React + Tailwind.
- Audience: individual Muslims tracking daily worship; all data is private per signed-in account.
- Core features: prayer/Qaza tracking, digital Tasbeeh, Durood library, Tahajjud tracking, Surah reading (Al-Mulk, Al-Waqi'ah), Islamic habits, daily reminders (ayah/hadith/dua), analytics, settings with data export.
- Backed by Supabase (auth + database); row-level security locked to the user's account.

## Brand personality & voice

- Calm, reverent, spiritually warm tone; respectful of religious sensitivities.
- Includes disclaimers where tools are personal estimates, not religious rulings (e.g., Qaza calculator).

## Visual design & UX direction

- Dashboard-first UX: greeting with Hijri + Gregorian dates, next prayer countdown, per-prayer times, quick summaries, daily verse.
- Prayer calendar uses monthly grid with colored per-prayer dots (on time / Qaza / missed) and tap-to-edit detail panel.
- Tasbeeh: tap-to-count ring, haptic feedback, preset + custom zikr, target options (33/100/500), undo/reset.
- Charts for 14-day activity, Qaza by prayer, habit consistency (analytics page).
- Uses `sonner` for toasts; lucide-react icons per global instructions.
- Auth-gated routing: all pages require sign-in.

## Decisions, constraints & rationale

- Prayer times use built-in calculation with a user-selectable method (no external API yet); saved prayer settings are not yet wired to calculations.
- Surah views show header + completion tracking only, not full ayah text/audio.
- Supabase chosen for private, secure per-account storage; full one-tap data export via file download.
- Codebase hygiene: type check, lint, and production build all pass; 6 minor lint warnings remain.

## Open questions & assumptions

- Natural next steps: full ayah-by-ayah Surah text with audio recitation, offline support, push-notification reminders.
- Reminder preferences currently stored but delivered in-app only (no push yet).
- Hijri date source and prayer calculation method defaults assumed acceptable via settings.
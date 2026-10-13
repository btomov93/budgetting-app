# Frontend local development

Requirements: Node.js 22, pnpm 11, and the backend running at `http://localhost:8000`.

```powershell
cd frontend
pnpm install --frozen-lockfile
pnpm dev
```

Open `http://localhost:5173`. The existing Vite development setup forwards API requests to the local backend. Set the backend's `ALLOWED_ORIGIN` to that exact browser origin.

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm build
```

## English and Bulgarian

The British and Bulgarian flag buttons are in the top-right header, next to the theme control, and on the sign-in screen. The active choice is visible and accessible to screen readers. Language changes immediately and is remembered in local storage; no reload is needed. Inline SVG flags work even when the operating system cannot render flag emoji.

`src/translations.ts` contains Bulgarian translations keyed by the English source messages. `src/i18n.tsx` contains the language store, interpolation, flag buttons, locale helpers, and browser validation localization. Components subscribe with `useLanguage()` and render messages through `tr()`. Pass complete sentences with named interpolation values instead of concatenating translated fragments.

Only default category labels are translated, using the backend's `system_key`. Custom category names, account names, notes, descriptions, and CSV column mappings remain literal. Money stays decimal-safe and the underlying currency remains EUR. Language changes do not clear unsaved form values or change API payloads. Browser-provided file picker/calendar chrome may follow the browser or operating-system language.

## Review improvements

- Incomplete report date ranges show a selection prompt instead of a permanent loading indicator.
- CSV mapping fields are disabled while a preview/import request is running, preventing a stale preview from being associated with changed fields.
- Closed mobile navigation is hidden from keyboard and accessibility navigation.
- Default account types have localized labels while their API values stay stable.

Run the backend category migration before launching this frontend against an existing database.

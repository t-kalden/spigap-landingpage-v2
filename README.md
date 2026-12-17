# SPIGap — React + Vite + Tailwind CSS 4

## Run locally

Use Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Keep your existing `.env.local` in the project root:

```env
VITE_FORMSPREE_FORM_ID=your_form_id
```

The demo form uses Formspree and requires name, work email, phone, and company. Set the same variable in Vercel and redeploy after changes. No test submissions were sent during the styling migration.

## Styling

Tailwind runs through `@tailwindcss/vite`. Responsive column layouts are utility classes directly in the React components. Shared treatments (buttons, typography, cards, fields) use Tailwind `@apply` in `src/styles.css`; custom CSS remains for the illustrated hero, gradients, animation, and precise brand details. Brand theme values are declared in `@theme` at the end of that file. Existing asset tokens remain available for custom effects.

Preflight is intentionally omitted to preserve existing browser typography and form defaults. `site-container` avoids a collision with Tailwind's built-in container utility.

Layouts start with one column on phones, use two columns for card groups at 768px, and their desktop layouts at 1024px. Alternating platform illustrations follow their text on mobile. Edit shared styles once rather than duplicating component rules.

## Production

```bash
npm run build
npm run preview
```

Vercel: Vite preset, build `npm run build`, output `dist`. `vercel.json` supports direct React route requests. Deploy through your existing repository; domain/DNS changes are unnecessary.

This package excludes dependencies, build output, and Git history. Keep your existing repository and local environment settings when applying the updated source.

## Dark mode

The header includes a keyboard-accessible sun/moon toggle on desktop and mobile. First visits follow the operating system's color preference; clicking the toggle saves an override in local storage (`spigap-theme`). The preference applies before React loads to avoid a light flash and syncs between tabs. If storage is blocked, the toggle still works for the current visit. Removing that storage entry restores system preference on reload.

Both themes use the same palette variables in `src/styles.css`. Tailwind's `dark:` variant is also available for future components, targeting `data-theme="dark"`. Illustrations keep their original white canvases to preserve the supplied artwork.

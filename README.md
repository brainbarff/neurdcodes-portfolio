# Luiz Balleza (`neurdcodes`) — Developer Portfolio

Personal portfolio, creative computing lab, and live-synced printable resume of **Ryan Luiz M. Balleza (`neurdcodes`)** — Aspiring Software Engineer and BSIT student at STI College Fairview, based in Rodriguez, Rizal, Philippines.

## Stack

- **Astro 7** (static output, zero UI frameworks)
- **Strict TypeScript** + **Modern Vanilla CSS** (`@layer reset, tokens, base, layout, components, utilities`)
- **Self-hosted fonts:** Space Grotesk + JetBrains Mono
- **Zero runtime libraries** — all animations, Web Audio synthesis, canvas graphics, and interactions are native browser APIs.

## Routes

- `/` — Main portfolio: Hero + `neurdcodes.sys` dossier, filterable **Tech Arsenal**, **Education & Credentials** tabs, macOS-style **Projects** modals, **Contact** CTA with clipboard copy, and the ocean-depth **Great Hammerhead Shark** scroll hunter.
- `/lab` — Creative computing playground: scroll-zooming interactive **Philippines Map**, **`neurdcodes@sti:~$` Mini CLI**, playable **Hammerhead Hunt** canvas arcade game, procedural **ASCII Wave Study**, and influences.
- `/resume` — Live-synced Harvard-style **Resume & Extended CV** (Calibri 11pt black) with 1-click **Download / Print PDF** (`@media print` strips all site chrome).
- `/404` — Custom HUD-styled fallback route.
- **Shortcuts:** Press `Ctrl + K` (or `⌘ + K`) anywhere to open the **Command Palette**, or click the header CRT icon (or run `jaws` in the Lab CLI / Command Palette) to launch **JAWS.SYS**.

## Updating Content (Single Source of Truth)

Editing these data files automatically updates the main portfolio, `/resume`, the `Ctrl + K` Command Palette, and the `/lab` CLI:

| File | What It Controls |
| --- | --- |
| `src/data/site.ts` | Identity, location, email, phone, social profile URLs, availability |
| `src/data/about.ts` | **Tech Arsenal** skills & colors, **Education** timeline |
| `src/data/projects.ts` | Featured Capstone (**Kenji's Kitchen**) & Academic Projects (cards, modals, resume bullets) |
| `src/data/resume.ts` | Career objective, relevant coursework, certifications, involvement, OJT availability |
| `src/data/archive.ts` | `/lab` visual craft disciplines, indie game goal, influences, epigraph |

## Commands

```bash
npm install        # Install dependencies
npm run dev        # Start local dev server
npm run check      # Run Astro & TypeScript diagnostics
npm run build      # Build static production site to dist/
npm run preview    # Preview the built dist/ folder locally
```

## Planned Development Upgrades

- **System Architecture & Data-Flow Diagrams inside Project Modals:** Interactive HUD workflow diagrams (already structured in `src/data/projects.ts`) for *Kenji's Kitchen*, *A3's Takoyaki & Burger*, and *Medicare HMS* when ready to expand project deep-dives.
- **Supabase Live Backend Integration:** Connect `PUBLIC_SUPABASE_URL` + `PUBLIC_SUPABASE_ANON_KEY` (via `supabase/feed-the-shark.sql`) to flip the Shark Tank counter from `LOCAL` to live `GLOBAL` mode and optionally power a visitor Guestbook / Message-in-a-Bottle wall.
- **Final Accent Lock-In & Deployment:** Lock in the final chosen accent color, retire the floating Accent switcher bar, update remaining social handles, and deploy live.

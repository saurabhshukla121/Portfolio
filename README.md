# Saurabh Shukla — Developer Portfolio

A single-page developer portfolio built with Astro, React, and TypeScript. It combines content rendered to HTML with interactive 3D scenes, scroll-driven section transitions, live coding statistics, and an EmailJS contact form.

The page follows seven sections: **Hero → About → Tech Stack → Experience → Coding Stats → Projects → Contact**.

## Features

- Draggable 3D avatar with momentum, boundary collisions, glitch effects, and an automatic return after 15 seconds of inactivity.
- Hero text that disintegrates into particles when the avatar overlaps it and recovers when it moves away on desktop pointer devices; mobile visitors receive static server-rendered text without loading the effect.
- Circular section reveals on larger screens, with a scroll-driven career timeline and section navigation.
- Live GitHub contributions displayed as an interactive 3D heatmap, with a 2D fallback and an accessible data table.
- LeetCode dashboard with solved counts, rankings, contest rating history, and badges.
- Validated contact form, email-copy action, India-time clock, and external scheduling link.
- Responsive layouts, keyboard focus styles, and reduced-motion handling for scroll, avatar, and particle effects.

## Technology stack

Versions below reflect the major versions declared in `package.json`; `package-lock.json` records resolved dependencies.

| Technology | Responsibility |
| --- | --- |
| Astro 7 | Page generation, layouts, component composition, and API routes |
| React 19 and TypeScript | Interactive components, local state, and shared data types |
| Tailwind CSS 4 and custom CSS | Theme tokens, utility classes, responsive layouts, and visual styling |
| GSAP and ScrollTrigger | Scroll-driven section reveals and career timeline animation |
| Three.js, React Three Fiber, and Drei | 3D rendering, model loading, camera controls, and tooltips |
| `postprocessing` | Avatar glitch and chromatic aberration effects |
| React Hook Form and EmailJS | Browser-side validation and message delivery |
| React Icons | Technology, company, and interface icons |
| Astro Cloudflare adapter | Cloudflare-compatible server runtime for the API routes |
| Vite | Build tooling through Astro and the Tailwind plugin |

Outfit and Fira Code are configured through Astro's font system. An external AI Designer runtime supplies starfield and noise-shimmer backgrounds through `data-aifx` attributes.

The technologies displayed in the portfolio's Tech Stack section describe the owner's skills. They are separate from this website's runtime dependencies.

## Getting started

### Requirements

- Node.js **22.12.0 or newer** and npm.
- A GitHub token for live contribution data.
- An EmailJS service, template, and public key for contact submissions.

The page can run without integration credentials; GitHub stats and contact submission report configuration errors until configured. LeetCode uses a public upstream by default.

### Local setup

1. Install dependencies from the repository root:

   ```sh
   npm install
   ```

2. Copy `.env.example` to `.env` for Astro build-time configuration, and `.dev.vars.example` to `.dev.vars` for local Cloudflare runtime configuration. Preserve any existing local values.
3. Populate the variables described below.
4. Start the development server in background mode:

   ```sh
   npm run dev -- --background
   ```

The default development address is [http://localhost:4321](http://localhost:4321). Check server status or logs for the actual address.

### Commands

| Command | Purpose |
| --- | --- |
| `npm run dev -- --background` | Start the background development server |
| `npm run astro -- dev status` | Inspect server status |
| `npm run astro -- dev logs` | Read server logs |
| `npm run astro -- dev stop` | Stop the background server |
| `npm run check` | Validate Astro components and TypeScript |
| `npm run validate` | Run the source checker and production build |
| `npm run build` | Generate the production build in `dist/` |
| `npm run preview` | Build and preview through the local Cloudflare runtime |
| `npm run deploy` | Validate, build, and deploy the Worker with Wrangler |

## Environment variables

| Variable | Where it is used | Purpose |
| --- | --- | --- |
| `GITHUB_TOKEN` | Server runtime | Authenticates the GitHub GraphQL request |
| `LEETCODE_API_BASE_URL` | Server runtime | Optional compatible upstream; defaults to `https://alfa-leetcode-api.onrender.com` |
| `LEETCODE_REFRESH_SECRET` | Server runtime | Authorizes manual LeetCode cache refreshes |
| `PUBLIC_EMAILJS_SERVICE_ID` | Browser, embedded at build time | EmailJS service identifier |
| `PUBLIC_EMAILJS_TEMPLATE_ID` | Browser, embedded at build time | EmailJS template identifier |
| `PUBLIC_EMAILJS_PUBLIC_KEY` | Browser, embedded at build time | EmailJS public key |

Use `.dev.vars` for local server runtime values and `.env` for the `PUBLIC_EMAILJS_*` values. The API routes check Cloudflare runtime bindings first and include an `import.meta.env` fallback. Public values copied into `.dev.vars` do not replace the Astro build-time configuration.

For deployment, configure server secrets in Cloudflare and public EmailJS values in the build environment. Rebuild after changing public values. Keep GitHub and refresh secrets server-only; never give them a `PUBLIC_` prefix. `.env` and `.dev.vars` are ignored by Git.

## Architecture

Astro assembles a prerendered page at `/`. React components become interactive through Astro's island hydration directives: `client:idle` for the hero avatar, `client:media` for desktop-only text disintegration, and `client:visible` for skills, statistics, project cards, and contact. The avatar and heatmap scene also use lazy imports to defer their larger modules.

Both API routes set `prerender = false` and run on demand in the Cloudflare runtime. The project has no database, CMS, authentication layer, or separate backend service. Sessions are disabled in the Astro configuration.

```mermaid
flowchart TD
    Page[Astro page and layout] --> Browser[HTML, CSS, and browser scripts]
    Browser --> Islands[React islands]
    Browser --> Scroll[GSAP scroll controller]
    Islands --> Avatar[Three.js avatar and text interaction]
    Islands --> GitHubUI[GitHub heatmap]
    Islands --> LeetCodeUI[LeetCode dashboard]
    Islands --> Contact[Contact form]
    GitHubUI --> GitHubRoute["/api/github-stats"]
    GitHubRoute --> GitHub[GitHub GraphQL and worker cache]
    LeetCodeUI --> LeetCodeRoute["/api/leetcode-stats"]
    LeetCodeRoute --> LeetCode[Public upstream and Cloudflare cache]
    Contact --> EmailJS[EmailJS]
```

### Project structure

```text
public/                        Avatar model, cursors, favicon, and robots.txt
src/
  components/
    sections/                  The seven page sections
    *.astro                    Shared wrappers, navigation, and word markup
    *.tsx                      React UI and 3D components
  config/contact.ts            Contact links and public EmailJS configuration
  data/techStack.ts             Typed technology categories, icons, and colors
  layouts/Layout.astro         HTML shell, metadata, fonts, and global effects
  pages/
    index.astro                Page composition
    api/github-stats.ts        GitHub server endpoint
    api/leetcode-stats.ts       LeetCode aggregation and caching endpoint
  scripts/scroll-experience.ts  Scroll timelines, navigation, and lifecycle cleanup
  styles/global.css            Theme, component styles, and responsive behavior
  types/                       Shared statistics response types
  env.d.ts                     Environment and Cloudflare module declarations
astro.config.mjs               Integrations, adapter, fonts, and Vite configuration
tsconfig.json                  Strict Astro TypeScript and React JSX settings
```

### Component responsibilities

| Component or group | Responsibility |
| --- | --- |
| `Layout.astro` | Document metadata, fonts, skip link, progress bar, backgrounds, and scroll navigation |
| `SectionPanel.astro` | Shared section surface, anchor, background effects, and content container |
| `ScrollOrchestrator.astro` | Navigation markup and scroll-controller initialization and cleanup |
| `HeroSection.astro`, `AboutSection.astro` | Introduction, CV/contact links, avatar placement, and biography |
| `TechStackSection.astro`, `SkillsGrid.tsx`, `TechCategory.tsx`, `TechCard.tsx` | Data-driven technology categories and cards |
| `ExperienceSection.astro` | Career roles, achievements, education, and the timeline track |
| `CodingStatsSection.astro` | Layout for the two live statistics components |
| `ProjectsSection.astro`, `TiltCard.tsx` | Featured projects and cursor-following glow; `TiltCard.tsx` exports `GlowCard` |
| `ContactSection.astro`, `ContactExperience.tsx` | Contact layout, validated form, notifications, clock, and social links |
| `DeferredHeroAvatar.tsx`, `HeroAvatar.tsx` | Deferred scene loading, canvas, camera, lights, loading state, and rendering activity |
| `AvatarModel.tsx`, `PhysicsScene.tsx`, `GlitchEffect.tsx` | GLB loading, custom motion simulation, pointer interaction, and postprocessing |
| `DisintegrationWords.astro`, `TextDisintegration.tsx` | Server-rendered word spans and avatar-driven DOM particle effects |
| `GithubHeatmap.tsx`, `GithubHeatmapScene.tsx` | Fetching, retry/fallback states, accessible table, instanced 3D boxes, shaders, and camera interaction |
| `LeetCodeStats.tsx` | Dashboard modules, loading/error states, badges, and a custom SVG contest chart |

### Scroll and animation behavior

At widths of at least 1024px and heights of at least 720px, with normal motion preferences, sections occupy fixed viewport layers. Native document scrolling drives GSAP timelines that expand each incoming section's circular `clip-path` through `--reveal-radius`. Each transition spans two viewport heights; Experience receives three additional viewport heights for its internal timeline.

Smaller or shorter viewports use normal document flow with simpler reveals. Reduced motion disables GSAP choreography. Section anchors remain `hero`, `about`, `skills`, `experience`, `stats`, `projects`, and `contact`.

Explicit navigation updates the URL and focus; passive scrolling updates the indicator without adding history entries. React islands stay mounted while navigating sections, preserving in-page form state. The controller dispatches `portfolio-section-change`, while avatar motion dispatches `avatar-position` so the text effect can react without shared React state.

The avatar uses custom velocity, damping, and boundary calculations rather than a physics-engine dependency. The GitHub scene uses instanced geometry and a custom shader for its animated contribution wave.

## Integrations

### GitHub contributions

`GET /api/github-stats` queries GitHub GraphQL for `saurabhshukla121` and returns the last year's contribution dates, counts, total, and generation timestamp. The browser calls this local endpoint; the GitHub token stays on the server.

- Successful responses are cached in the warm worker instance for **12 hours**. This memory cache is not durable across worker restarts.
- Responses send `s-maxage=43200, stale-while-revalidate=86400` cache headers.
- If an upstream refresh fails and an older memory entry exists, it is served as a fallback.
- Missing configuration returns HTTP 503; upstream failure without cached data returns HTTP 502.
- `X-Github-Data-Source` identifies the response source.

Use a read-only GitHub token authorized to query the profile's contributions. To rotate it, update the Cloudflare secret, restart or redeploy, verify the endpoint, and revoke the previous token.

The frontend provides retry controls, a 2D fallback for unavailable WebGL, and a screen-reader table. The 3D view supports drag rotation, per-day tooltips, and reset-to-default controls.

### LeetCode dashboard

`GET /api/leetcode-stats` aggregates contest, history, solved, badges, and profile feeds for `_SithCoder_` through the public alfa-leetcode-api instance. Requests run concurrently with a shared nine-second timeout. No LeetCode credentials, cookies, or session data are used.

- Cloudflare Cache API entries and worker memory provide a **24-hour fresh cache**.
- Separate stale entries have a **seven-day TTL** and can fill missing modules or serve as outage fallbacks. Partial merged results are written back to the cache.
- Responses expose `partial`, `stale`, and per-module errors; total failure without cached data returns HTTP 502.
- HTTP responses use `private, no-store`; caching is managed explicitly inside the endpoint.
- `X-Leetcode-Data-Source` identifies the response source.

To refresh immediately, configure `LEETCODE_REFRESH_SECRET`, then send it from a trusted client:

```sh
curl -H "X-Refresh-Secret: your-secret" "https://your-site.example/api/leetcode-stats?refresh=true"
```

An invalid or missing refresh secret returns HTTP 401. To change providers, set `LEETCODE_API_BASE_URL` to a compatible self-hosted instance.

Both statistics components fetch when hydrated and on retry; they do not continuously poll.

### Contact and scheduling

The contact island validates name, email, reason, optional custom reason, and a 10–1000-character message using React Hook Form. Valid submissions go directly to EmailJS; there is no `/api/contact` route.

Configure an EmailJS template accepting `name`, `email`, `reason`, `custom_reason`, `message`, `submitted_at`, and `to_email`. Set the template recipient to `saurabh022000@gmail.com` rather than trusting a browser-supplied recipient. EmailJS's public key is intended for browser use; account and mail-service credentials stay in EmailJS.

Contact links and the email address are centralized in `src/config/contact.ts`. The scheduling action opens the 30-minute Calendly page in a new tab without a global scheduling embed.

## Updating content

| Change | Edit |
| --- | --- |
| Name, introduction, focus areas, or CV link | `src/components/sections/HeroSection.astro` |
| Biography | `src/components/sections/AboutSection.astro` |
| Skills and technology icons | `src/data/techStack.ts` |
| Career history or education | `src/components/sections/ExperienceSection.astro` |
| Project descriptions and destinations | `src/components/sections/ProjectsSection.astro` |
| Contact email or social/scheduling links | `src/config/contact.ts` and the EmailJS recipient configuration |
| GitHub or LeetCode profile | Username constants in the API routes and profile links in `CodingStatsSection.astro` |
| Avatar asset | `public/model.glb`; adjust scale and bounds in the avatar components as needed |
| Colors, layouts, typography, or breakpoints | `src/styles/global.css` and `astro.config.mjs` for font configuration |
| Section order or navigation | `src/pages/index.astro` and `src/components/ScrollOrchestrator.astro` |

Keep section IDs aligned with the scroll controller and CSS selectors when changing navigation.

## Build and deployment

Run `npm run build` to generate `dist/`. The project is configured for Cloudflare Workers through `@astrojs/cloudflare` and the committed `wrangler.jsonc`. A static-file-only host will not provide the live API routes.

Configure the public EmailJS variables before building. Add the server-only values as encrypted Worker secrets before the first deployment:

```sh
npx wrangler secret put GITHUB_TOKEN
npx wrangler secret put LEETCODE_REFRESH_SECRET
```

Deploy with `npm run deploy`. Wrangler uses `eminent-eclipse` as the Worker name, serves the Astro build through the `ASSETS` binding, and persists Worker logs through Cloudflare observability. `LEETCODE_API_BASE_URL` remains optional because the application includes a default upstream.

Framework references: [Astro components](https://docs.astro.build/en/basics/astro-components/), [React and other framework components](https://docs.astro.build/en/guides/framework-components/), and [routing](https://docs.astro.build/en/guides/routing/).

## Verification and current limitations

Run `npm run validate` after implementation changes, then verify the affected interactions in the browser. CI runs the same source check and production build for pushes and pull requests.

Useful manual checks:

- All seven anchors, browser Back/Forward, and reload on a section hash.
- Desktop circular reveals and the full Experience timeline.
- Mobile and short viewports, keyboard navigation, and reduced-motion preferences.
- Avatar dragging, tap-to-spin, text recovery, and return after inactivity.
- Statistics loading, error/retry states, heatmap rotation/reset, and 2D fallback.
- Contact validation, form values after leaving and returning, and delivery with configured EmailJS credentials.

Known limitations:

- Both featured project links currently point to `#` and need real destinations.
- Background effects depend on the external AI Designer runtime; live data and email delivery depend on their respective services.
- The avatar and text effects have rendering activity controls; the heatmap does not currently have equivalent offscreen frame-loop controls.
- `docs/scroll-experience.md` describes an older scroll implementation and predates the live integrations. Use this README and the current source for the implemented behavior.

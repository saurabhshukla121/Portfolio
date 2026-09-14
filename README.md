# Astro Starter Kit: Minimal

```sh
npm create astro@latest -- --template minimal
```

> 🧑‍🚀 **Seasoned astronaut?** Delete this file. Have fun!

## 🚀 Project Structure

Inside of your Astro project, you'll see the following folders and files:

```text
/
├── public/
├── src/
│   └── pages/
│       └── index.astro
└── package.json
```

Astro looks for `.astro` or `.md` files in the `src/pages/` directory. Each page is exposed as a route based on its file name.

There's nothing special about `src/components/`, but that's where we like to put any Astro/React/Vue/Svelte/Preact components.

Any static assets, like images, can be placed in the `public/` directory.

## 🧞 Commands

All commands are run from the root of the project, from a terminal:

| Command                   | Action                                           |
| :------------------------ | :----------------------------------------------- |
| `npm install`             | Installs dependencies                            |
| `npm run dev`             | Starts local dev server at `localhost:4321`      |
| `npm run build`           | Build your production site to `./dist/`          |
| `npm run preview`         | Preview your build locally, before deploying     |
| `npm run astro ...`       | Run CLI commands like `astro add`, `astro check` |
| `npm run astro -- --help` | Get help using the Astro CLI                     |

## 👀 Want to learn more?

Feel free to check [our documentation](https://docs.astro.build) or jump into our [Discord server](https://astro.build/chat).

## Live GitHub contribution heatmap

The Coding Stats section requests contribution data from `/api/github-stats`. That
endpoint runs on Cloudflare and is the only code that can read `GITHUB_TOKEN`; the
browser never calls GitHub directly. Successful GitHub GraphQL responses are cached
in the warm worker instance for 12 hours. Responses also send Cloudflare-compatible
`s-maxage=43200, stale-while-revalidate=86400` cache headers. If a refresh fails and an
older in-memory response exists, the endpoint serves that stale response instead of
breaking the section.

For local Cloudflare development, copy `.dev.vars.example` to `.dev.vars` and set a
fine-grained, read-only GitHub token belonging to `saurabhshukla121`. For a deployed
site, create a Cloudflare secret named `GITHUB_TOKEN`; never use a `PUBLIC_` prefix.
The token only needs read access to the profile/contribution data and must not receive
write or administration permissions.

To rotate the token, create the replacement in GitHub, update the Cloudflare secret,
deploy or restart the worker, confirm `/api/github-stats` returns data, and then revoke
the previous token.

## Live LeetCode dashboard

The LeetCode React island requests only `/api/leetcode-stats`. That server route
aggregates the public profile endpoints for `_SithCoder_`, then stores the normalized
response in Cloudflare's Cache API for 24 hours. A worker-memory cache provides the
same 24-hour behavior during local development or when the Cache API is unavailable.
A second cache entry is retained for up to seven days and is clearly marked as stale
when an upstream outage requires it. Individual upstream failures are also reported
per dashboard module so one missing feed does not hide the remaining stats.

Set `LEETCODE_REFRESH_SECRET` as a server-only Cloudflare secret. To refresh immediately,
send that value in a header; it never needs to reach browser code:

```sh
curl -H "X-Refresh-Secret: your-secret" "https://your-site.example/api/leetcode-stats?refresh=true"
```

`LEETCODE_API_BASE_URL` defaults to the public alfa-leetcode-api instance. To migrate
later, deploy a compatible self-hosted instance and update this environment variable;
the API response and frontend component need no code changes. No LeetCode credentials,
cookies, or session data are used.

## Contact form

The Contact section is a React island that validates submissions in the browser and
sends them through EmailJS. Copy `.env.example` to `.env` for local development. In
Cloudflare Pages, add these build-time environment variables for both Preview and
Production, then redeploy so Astro can include them in the client bundle:

```text
PUBLIC_EMAILJS_SERVICE_ID=service_6uy6lf9
PUBLIC_EMAILJS_TEMPLATE_ID=template_1kzr7ad
PUBLIC_EMAILJS_PUBLIC_KEY=bMVvQRyJUceozaVWW
```

The EmailJS template must accept `name`, `email`, `reason`, `custom_reason`, `message`,
`submitted_at`, and `to_email`. Set the template recipient to
`saurabh022000@gmail.com`; do not accept a recipient address from an untrusted form
field. The public key is designed for browser use, while account credentials and mail
service secrets remain inside EmailJS.

The scheduling action opens the existing 30-minute Calendly page in a new tab, so the
site does not load an additional global scheduling script.

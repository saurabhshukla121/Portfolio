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

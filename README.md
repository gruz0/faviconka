# Faviconka

Drop in one SVG and get every favicon file a site needs, plus the HTML tags to paste. It runs in the browser, so your file is never uploaded, and there is a command-line version for generating the files straight into a project.

[Open Faviconka](https://gruz0.github.io/faviconka/) · [View the source](https://github.com/gruz0/faviconka)

![Faviconka showing browser tab, iPhone and Android previews generated from one SVG](public/og-image.png)

## What you get

| File | What it is for |
| --- | --- |
| `favicon.svg` | Your SVG, unchanged. Browsers that support SVG icons use it |
| `favicon.ico` | Fallback with 16, 32 and 48 px frames |
| `apple-touch-icon.png` | iPhone and iPad home screen, 180 px, a full square because iOS rounds the corners itself |
| `icon-192.png`, `icon-512.png` | Manifest icons |
| `icon-maskable-512.png` | Android adaptive icon, with the artwork kept in the middle because Android crops it |
| `manifest.webmanifest` | App name, colours and the PNG icons |

It also writes the `<link>` tags for `<head>`. The `.ico` link carries `sizes="32x32"` on purpose: with `sizes="any"` Chrome prefers the `.ico` over the SVG.

The set follows the advice commonly given for favicons today, such as [How to favicon in six files that fit most needs](https://evilmartians.com/chronicles/how-to-favicon-in-six-files-that-fit-most-needs). It is community guidance, not a standard, and browser behaviour changes.

## Use it in the browser

Drop an SVG, check the previews, then download the files one by one or as a `.zip` and paste the tags. The options let you set:

- the app name for the manifest
- the tile colour behind the iPhone and Android icons (by default the fill of the SVG's first `<rect>`)
- the theme colour
- how much padding the iPhone and Android icons get
- where the files are served from: the site root, a Vite `index.html` (`%BASE_URL%`) or another folder
- a simpler SVG for the 16 px frame, for artwork whose detail disappears at that size

Nothing leaves your device. The app uses cookie-free Umami analytics on its production host with a few fixed events (icons generated, file or zip downloaded, tags copied). Your SVG, its name and your colours are not part of them.

## Use it from the command line

```bash
bun install
bun run faviconka ../my-app/public/favicon.svg --base '%BASE_URL%'
```

It writes the files next to the SVG (or into `--out <dir>`) and prints the tags. Run it again after changing the SVG. `bun run faviconka` with no arguments lists every option. With `--check` it writes nothing and exits with 1 if the files in the folder differ from what would be written.

The same code runs in the browser and in the CLI, with the same renderer ([resvg](https://www.npmjs.com/package/@resvg/resvg-wasm) compiled to WebAssembly), so the files are identical byte for byte.

## Assumptions

The tile colour is read from the first `<rect>` that has a plain colour fill. If your SVG has none, the iPhone and Android icons get a white tile and you are told so: set a tile colour in that case. The renderer handles common SVG features but not everything a browser does, so look at the previews before you ship.

## Run locally

```bash
bun install
bun run dev
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for project scripts, checks and deployment notes.

## About the author

I'm [Alexander Kadyrov](https://alexkadyrov.com/), a founding engineer based in Dubai with 20+ years of shipping software. I take a product from the first user conversation to production, without a manager. Faviconka is an example of the kind of focused tool I like to ship: one job, no sign-up, nothing sent to a server.

**I'm open to founding engineer roles.** I'm looking for an early startup with a problem worth solving, where I own a part of the product end to end. If that's you, [email me](mailto:hi@alexkadyrov.com?subject=Founding%20engineer%20role) or message me on [LinkedIn](https://www.linkedin.com/in/alexanderkadyrov/). In the meantime I take on short projects: [book a call](https://cal.com/alexkadyrov/startups).

I'm also building [Say42](https://say42.com/?utm_source=faviconka&utm_medium=readme), which helps you post on social media every day, even when your week gets busy.

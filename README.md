# Mount JEE NEET — "The Ascent"

A static, no-build website: one scroll is one climb of a procedural Himalayan peak, from the valley at night (hero) to the summit at dawn (contact).

```
index.html    all content (semantic HTML, SEO tags, JSON-LD)
styles.css    design system, layout, CSS fallback sky
main.js       CONFIG, UI behaviour, and the Three.js scene (ES module)
favicon.svg   logo mark
```

Three.js 0.160.0 is loaded from jsDelivr through the import map in `index.html`. Fonts come from Google Fonts. There are no other dependencies, images, models or textures.

## Preview locally

The page uses an ES module, so open it through a local server (not by double-clicking the file):

```bash
# from inside this folder
python -m http.server 8000
# or
npx serve .
```

Then visit <http://localhost:8000>.

Useful when testing:

- `?gl=force` at the end of the URL allows the 3D scene on software-rendered WebGL (virtual machines, remote desktops). Without it those machines get the CSS sky on purpose, because software rendering is too slow.
- Turn on "Reduce motion" in your OS to see the reduced-motion version (the camera steps from camp to camp, nothing animates).

## Deploy

Upload the four files as they are. All URLs are relative, so the site also works from a sub-folder.

- **Netlify / Cloudflare Pages:** drag the folder onto the dashboard. No build command, publish directory `.`.
- **Vercel:** `npx vercel --prod` in this folder, or import the repository with the framework preset "Other" and no build step.
- **GitHub Pages:** push the files to a repository and enable Pages for the branch root.

Point your domain at the host. The canonical URL, Open Graph URL and JSON-LD `url` in `index.html` are set to `https://www.mountjeeneet.com/`, which assumes the site is served from the `www` host. Confirm this before launch (see "Before launch").

## What to edit

Everything you are likely to change lives in the `CONFIG` object at the top of `main.js`:

| Key | What it does |
|---|---|
| `siteName` | Name used in the enquiry message (WhatsApp, email, form backend) |
| `phoneDisplay`, `phoneE164` | Phone number shown on the page and used for tap-to-call links |
| `whatsappNumber` | Number that receives enquiries, country code + number, digits only |
| `emailInfo`, `emailAdmissions` | Addresses shown on the page; email enquiries go to `emailAdmissions` |
| `batchStart` | Status text in the hero badge, e.g. `Admissions Open` or `Starting 6th July 2027` |
| `FORM_ENDPOINT` | Optional form backend URL (see below) |
| `altitudeBase`, `altitudeSummit` | The decorative metres read-out on the progress indicator |
| `enable3D` | Set to `false` to switch the WebGL scene off |

If you change the phone, emails or batch date, also change them in `index.html`. That copy is what search engines, link previews and visitors without JavaScript see. The places are:

- the visible text (hero badge, call-to-action band, contact cards, footer) and its `tel:` / `mailto:` links,
- `<meta name="description">`, `og:description` and `twitter:description` (all three end with "Admissions open."),
- the JSON-LD block (description, telephone, both emails),
- the enquiry form's `action="mailto:…"` (the admissions email used when JavaScript is off).

### How the enquiry form sends

A static host has no server, so by default the form:

1. validates the fields (required fields, 10-digit Indian mobile number, email format),
2. opens a WhatsApp chat to `whatsappNumber` with the details pre-filled,
3. tells the visitor to press Send in WhatsApp, and offers an "or send by email instead" link built from the same details.

It never says "sent", because opening WhatsApp does not send anything.

To receive enquiries directly instead, set `FORM_ENDPOINT` to a URL that accepts a JSON `POST` (Formspree, Getform, Basin, a Google Apps Script web app, your own API). The form then posts
`{ name, class, exam, phone, email, message, source, submittedAt }` (`source` is the host name the page was served from) and shows success or failure inline. On failure it offers the WhatsApp and email links.

Without JavaScript the form falls back to a plain `mailto:` submission, and the hint under the button says so ("Opens your email app with your details.").

## Before launch

- **Production address:** only the email domain (`mountjeeneet.com`) is confirmed. If the site will be served from `https://mountjeeneet.com/` rather than `https://www.mountjeeneet.com/`, change the three places in `index.html` that carry the address: `<link rel="canonical">`, `og:url`, and `"url"` in the JSON-LD block.
- **Share image:** there is no `og:image`, because no image file ships with the site. Add a 1200×630 PNG or JPG, then add `og:image` and `twitter:image` tags with its absolute URL (and change `twitter:card` to `summary_large_image`) if you want a preview picture in WhatsApp and social shares.
- **Altitude figures:** 800 m and 7,816 m are decorative (roughly Gauchar and Nanda Devi). Change them in `CONFIG` if you prefer other numbers.
- **Copy:** the text is taken from the existing site. Claims such as "guided hundreds of students to IITs" and "top rankers year after year" should be ones you can stand behind.

## How it behaves

- The 3D canvas is a fixed background layer and never receives input. Native scrolling is untouched.
- Camera progress comes from the real positions of the sections, re-measured on resize, and is smoothed in a single animation loop that pauses when the tab is hidden.
- Three quality tiers are chosen from the device (pixel ratio cap, terrain detail, particle counts). If frames run slow because of the scene (not because the browser caps the frame rate, as in a phone's low-power mode), quality steps down automatically.
- If WebGL, the CDN or import maps are unavailable, the page shows a CSS night-to-dawn sky with a mountain silhouette and everything else works as normal.

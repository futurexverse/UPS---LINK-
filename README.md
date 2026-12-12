# UPS Delivery Experience

A polished, UPS-inspired delivery website built for a final-year project presentation.

## Run it

```powershell
npm start
```

Then open <http://localhost:3000>.

No `npm install` is required — the project uses only Node.js built-in modules.

## Account

Only one account is enabled:

- **Email:** `Malakhijordan74@gmail.com`
- **Password:** `Tesla247`

New account creation is disabled, and all other accounts are removed when the server starts.

## Featured shipment

The account comes with one saved shipment:

`6280591638275069284612`

It resolves to a detailed in-transit UPS Ground journey (Columbus, OH → Louisville, KY → Roxbury, MA)
with a live progress bar, route, ETA, scan history and delivery updates. The package was shipped on
December 11, 2026 and is expected to be delivered on December 15, 2026.

Only this tracking number is enabled. Other numbers return a "shipment not found" message, and the
reference lookup works with `ORD-628059`.

## Pages

- `/` — home page with tracking, services, business solutions and newsroom
- `/login` — login page
- `/track` — tracking, reference lookup and proof-of-delivery lookup
- `/my-ups` — My UPS dashboard (requires login)

## Project structure

```
server.js          zero-dependency Node.js server, sessions, auth and JSON storage
tracking.js        fixed shipment data and tracking lookup
data/              local JSON persistence (created automatically)
public/            pages, partials, CSS, JavaScript and images
```

## Images

Photography is sourced from [Pexels](https://www.pexels.com/) and stored locally in
`public/assets/images/` so the site works offline. Photo IDs: 4391479, 4391480, 6169662, 4483942,
1117211, 7363105, 4481258, 2026324, 9800002 and 4481259.

## Note

This is an independent educational demonstration. It is not affiliated with, endorsed by, or
connected to United Parcel Service of America, Inc. All tracking events and statistics are simulated.

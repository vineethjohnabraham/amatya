# AMATYA · अमात्य

**Quiet Strength for Busy Lives · Dignified Livelihood Across India**

AMATYA is a contemporary family-care service inspired by Kautilya's *Arthaśāstra*. Each family gets one trusted person, their **Amatya**, who remembers the details, coordinates the people and services the family relies on, and follows through.

## What's here

| Folder / file | What it is |
|---|---|
| [`portal/`](portal/) | **AMATYA Portal**: Node.js (Express + SQLite) + React web app where Amatyas track households, tasks, check-ins and journals. Includes public About and Sign-up pages, admin review of sign-ups, team accounts and demo accounts. See [portal/README.md](portal/README.md) |
| [`portal/README-CPANEL.md`](portal/README-CPANEL.md) | How to host the portal with cPanel's *Setup Node.js App* (no `npm install` needed on the server) |
| `AMATYA_Pitch_Deck_v3.pptx` | Pitch deck |
| [`deck-source/`](deck-source/) | Scripts and artwork that generate the deck (pptxgenjs) |
| [`Logo/`](Logo/) | Vector logo: emblem and lockups in SVG and PNG |
| [`Competitor_Landscape.md`](Competitor_Landscape.md) | Competitors in India and worldwide |
| [`AMATYA_Poster_Prompts.md`](AMATYA_Poster_Prompts.md), [`AMATYA_Poster_Prompts_Branded.md`](AMATYA_Poster_Prompts_Branded.md) | Image-generation prompts for posters |

## Run the portal locally

Needs Node.js 22.13 or newer.

```bash
cd portal
npm install
npm run dev        # http://localhost:3000
npm test           # API tests
```

## Build the cPanel package

```bash
cd portal
npm run build
npm run package:cpanel   # → portal/release/amatya-portal (zip its contents and upload)
```

Not a medical, nursing or emergency service.

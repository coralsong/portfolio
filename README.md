# Portfolio

A minimal artwork portfolio: Next.js (App Router), Tailwind CSS and Sanity CMS. It's built to deploy on Vercel.

- `/`: grid of artworks
- `/work/[slug]`: a single artwork with title, medium, dimensions, year and description
- `/about`: bio, email and links
- `/studio`: Sanity Studio, where you upload and edit work

## 1. Connect Sanity (one time)

1. Create a free project at <https://www.sanity.io/manage> (or run `npx sanity@latest init`, choose "Create new project", and skip the extra setup steps).
2. Copy `.env.example` to `.env.local` and paste in your **Project ID**:
   ```
   NEXT_PUBLIC_SANITY_PROJECT_ID=yourid
   NEXT_PUBLIC_SANITY_DATASET=production
   ```
3. In the Sanity dashboard → your project → **API → CORS origins**, add
   `http://localhost:3000` and tick **Allow credentials**. (Add your Vercel URL here as well after you deploy.)

## 2. Run locally

```bash
npm install
npm run dev
```

Open <http://localhost:3000/studio> and log in. Then:

- **Site settings**: your name, bio, email and links
- **Artworks → +**: title, slug (click *Generate*), image, then optionally year, medium, dimensions and description. Click **Publish**.

New work shows up on the site within about a minute (pages are cached and refresh in the background).

## 3. Deploy to Vercel

1. Push this repo to GitHub.
2. At <https://vercel.com/new>, import the repo. The framework is detected automatically.
3. Add the same two environment variables (`NEXT_PUBLIC_SANITY_PROJECT_ID` and `NEXT_PUBLIC_SANITY_DATASET`) and deploy.
4. Add `https://your-site.vercel.app` (and any custom domain) to Sanity's CORS origins with credentials allowed.

## Design

The palette and typeface are set in `src/app/globals.css` (the `@theme` block). Page layouts are in `src/app/(site)/`.

### Using licensed Akzidenz-Grotesk

Akzidenz-Grotesk is a commercial typeface from Berthold, so the repo doesn't include it. Until you add it, the site uses Akzidenz-Grotesk if a visitor has it installed. Otherwise it falls back to Helvetica Neue or Arial. After you buy a webfont license:

1. Put the `.woff2` files in `src/app/fonts/`.
2. In `src/app/layout.tsx`:
   ```tsx
   import localFont from "next/font/local";
   const akzidenz = localFont({
     src: [
       { path: "./fonts/AkzidenzGrotesk-Regular.woff2", weight: "400" },
       { path: "./fonts/AkzidenzGrotesk-Medium.woff2", weight: "500" },
     ],
     variable: "--font-akzidenz",
   });
   // then: <html lang="en" className={akzidenz.variable}>
   ```
   `globals.css` already reads `--font-akzidenz`, so you don't need to change anything else.

## Content model

Schemas live in `src/sanity/schemaTypes/`. To add fields, such as a series or tags, edit `artwork.ts` and then update the GROQ queries in `src/sanity/queries.ts`.

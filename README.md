# Sam Films — Movie Hub & Ad Network Engine

A full-featured movie streaming platform built for Sam Films, a Rwandan movie translation service. The platform allows admins to upload movies and sponsor banners, while visitors can browse and stream movies directly in the browser.

## Key Technologies

- **Framework**: TanStack Start (React, SSR)
- **Database**: Netlify Database (Postgres via Drizzle ORM) — stores movie metadata and ad records
- **Object Storage**: Netlify Blobs — stores chunked video files and ad banner images
- **Hosting**: Netlify (serverless functions, edge-optimized)

## Features

- 🎬 Movie catalog with search
- 📺 In-browser video player with adjustable screen size (Small / Normal / Theater)
- ☁️ Admin panel for uploading movies via chunked upload
- 📣 Ad manager for two sponsor slots (below player and above catalog)
- 📞 Contact footer with WhatsApp / phone links

## Running Locally

```bash
npm install
netlify dev
```

> Requires the Netlify CLI and a linked Netlify site for Blobs and Database access.

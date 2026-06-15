# AGENTS.md — Sam Films Project

This document provides an overview of the Sam Films project for developers and AI agents.

## Project Overview

Sam Films is a Rwandan movie streaming and ad network platform. Admins upload movie videos and sponsor banners; visitors browse the catalog and stream movies in the browser.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Framework | TanStack Start (React SSR) |
| Database | Netlify Database (Postgres, Drizzle ORM) |
| Object Storage | Netlify Blobs |
| Build | Vite 7 |
| Language | TypeScript |
| Deployment | Netlify |

## Directory Structure

```
src/
  routes/
    index.tsx              # Main Sam Films page — full UI (header, theater, catalog, admin panel, footer)
    __root.tsx             # Root shell: <html>, <head> with Font Awesome, <body>
    api/
      movies/
        index.ts           # GET /api/movies — list all movies
        chunk.ts           # POST /api/movies/chunk — upload one 4MB video chunk
        finalize.ts        # POST /api/movies/finalize — write DB record after all chunks uploaded
        $id.ts             # DELETE /api/movies/:id — remove movie and all blobs
      videos/
        $id.ts             # GET /api/videos/:id — serve video with HTTP Range support
      ads/
        index.ts           # GET /api/ads, POST /api/ads — list / create ad
        $position.ts       # DELETE /api/ads/:position — remove ad record + blob
      ad-images/
        $key.ts            # GET /api/ad-images/:key — serve ad banner image from Blobs

db/
  schema.ts               # Drizzle schema: movies table, ads table
  index.ts                # Drizzle client using netlify-db adapter

drizzle.config.ts         # Drizzle Kit config → outputs to netlify/database/migrations/
netlify/database/migrations/  # SQL migration files applied automatically on deploy
```

## Data Flow

### Video Upload (chunked)
1. Client splits file into 4MB chunks
2. Each chunk → base64 → `POST /api/movies/chunk` → decoded → stored in Blobs as `{movieId}/{chunkIndex}`
3. After all chunks: `POST /api/movies/finalize` inserts row in `movies` table

### Video Streaming
- Browser `<video>` sends `Range` requests automatically
- `GET /api/videos/:id` reads the Range header, loads the relevant 4MB chunk(s) from Blobs, slices to exact byte range, returns `206 Partial Content`

### Ads
- Ad image stored in `ad-images` Blobs store; metadata in `ads` Postgres table
- Uploading a new ad to an existing position deletes old record and blob (upsert via delete + insert)

## Non-Obvious Decisions

- **Chunked upload**: Netlify Functions buffer requests at 6MB. 4MB chunks (5.3MB as base64 JSON) stay within that limit.
- **Range serving**: Only chunks intersecting the requested range are loaded — memory stays bounded regardless of movie size.
- **Scoped CSS**: The index.tsx page uses an inline `<style>` block with `sf-` prefixed class names to avoid collisions with any global resets.
- **No admin auth**: The admin panel is open. Add Netlify Identity if authentication is needed in the future.

## Development

```bash
npm install
netlify dev   # Starts local dev server with Netlify platform emulation on port 8889
```

After schema changes, regenerate migrations:
```bash
npx drizzle-kit generate
```

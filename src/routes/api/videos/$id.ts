import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { movies } from "../../../../db/schema.js";
import { getStore } from "@netlify/blobs";
import { eq } from "drizzle-orm";

const CHUNK_SIZE = 4 * 1024 * 1024; // 4MB per chunk

export const Route = createFileRoute("/api/videos/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { id } = params;

        const result = await db.select().from(movies).where(eq(movies.id, id));
        if (!result.length) {
          return new Response("Not found", { status: 404 });
        }

        const movie = result[0];
        const totalSize = movie.totalChunks * CHUNK_SIZE;
        const rangeHeader = request.headers.get("Range");

        const store = getStore("video-chunks");

        if (!rangeHeader) {
          // Return first chunk for initial load
          const chunk = await store.get(`${id}/0`, { type: "arrayBuffer" });
          if (!chunk) return new Response("Video not found", { status: 404 });
          return new Response(chunk, {
            headers: {
              "Content-Type": movie.fileType,
              "Content-Length": String(chunk.byteLength),
              "Accept-Ranges": "bytes",
            },
          });
        }

        // Parse Range header: bytes=start-end
        const match = rangeHeader.match(/bytes=(\d+)-(\d*)/);
        if (!match) {
          return new Response("Invalid Range", { status: 416 });
        }

        const rangeStart = parseInt(match[1], 10);
        const rangeEnd = match[2] ? parseInt(match[2], 10) : Math.min(rangeStart + CHUNK_SIZE - 1, totalSize - 1);

        // Which chunks cover this range?
        const startChunk = Math.floor(rangeStart / CHUNK_SIZE);
        const endChunk = Math.floor(rangeEnd / CHUNK_SIZE);

        // Load needed chunks
        const buffers: ArrayBuffer[] = [];
        for (let i = startChunk; i <= endChunk; i++) {
          const buf = await store.get(`${id}/${i}`, { type: "arrayBuffer" });
          if (buf) buffers.push(buf);
        }

        if (!buffers.length) {
          return new Response("Chunk not found", { status: 404 });
        }

        // Combine buffers
        const combined = new Uint8Array(buffers.reduce((acc, b) => acc + b.byteLength, 0));
        let offset = 0;
        for (const buf of buffers) {
          combined.set(new Uint8Array(buf), offset);
          offset += buf.byteLength;
        }

        // Slice to exact requested range
        const localStart = rangeStart - startChunk * CHUNK_SIZE;
        const localEnd = localStart + (rangeEnd - rangeStart + 1);
        const slice = combined.slice(localStart, localEnd);
        const contentLength = rangeEnd - rangeStart + 1;

        return new Response(slice.buffer, {
          status: 206,
          headers: {
            "Content-Type": movie.fileType,
            "Content-Range": `bytes ${rangeStart}-${rangeEnd}/${totalSize}`,
            "Content-Length": String(contentLength),
            "Accept-Ranges": "bytes",
          },
        });
      },
    },
  },
});

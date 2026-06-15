import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { movies } from "../../../../db/schema.js";
import { getStore } from "@netlify/blobs";
import { eq } from "drizzle-orm";

export const Route = createFileRoute("/api/movies/$id")({
  server: {
    handlers: {
      DELETE: async ({ params }) => {
        const { id } = params;

        const existing = await db.select().from(movies).where(eq(movies.id, id));
        if (!existing.length) {
          return Response.json({ error: "Movie not found" }, { status: 404 });
        }

        const movie = existing[0];
        const store = getStore("video-chunks");

        // Delete all chunks
        for (let i = 0; i < movie.totalChunks; i++) {
          await store.delete(`${id}/${i}`);
        }

        await db.delete(movies).where(eq(movies.id, id));

        return Response.json({ success: true });
      },
    },
  },
});

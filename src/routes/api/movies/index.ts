import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { movies } from "../../../../db/schema.js";
import { getStore } from "@netlify/blobs";
import { desc } from "drizzle-orm";

export const Route = createFileRoute("/api/movies/")({
  server: {
    handlers: {
      GET: async () => {
        const allMovies = await db
          .select()
          .from(movies)
          .orderBy(desc(movies.createdAt));
        return Response.json(allMovies);
      },
    },
  },
});

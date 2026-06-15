import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { movies } from "../../../../db/schema.js";

// Finalize a movie upload after all chunks are stored
// Body: { movieId, title, cast, description, totalChunks, fileType }
export const Route = createFileRoute("/api/movies/finalize")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json() as {
          movieId: string;
          title: string;
          cast: string;
          description: string;
          totalChunks: number;
          fileType: string;
        };

        const { movieId, title, cast, description, totalChunks, fileType } = body;

        if (!movieId || !title || !totalChunks) {
          return Response.json({ error: "Missing required fields" }, { status: 400 });
        }

        const [movie] = await db.insert(movies).values({
          id: movieId,
          title,
          cast: cast || "",
          description: description || "",
          totalChunks,
          fileType: fileType || "video/mp4",
        }).returning();

        return Response.json(movie, { status: 201 });
      },
    },
  },
});

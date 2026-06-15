import { createFileRoute } from "@tanstack/react-router";
import { getStore } from "@netlify/blobs";

// Upload a single video chunk (base64-encoded)
// Body: { movieId, chunkIndex, data: base64string }
export const Route = createFileRoute("/api/movies/chunk")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = await request.json() as {
          movieId: string;
          chunkIndex: number;
          data: string; // base64
        };

        const { movieId, chunkIndex, data } = body;

        if (!movieId || chunkIndex === undefined || !data) {
          return Response.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Decode base64 to binary
        const binaryStr = atob(data);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        const store = getStore("video-chunks");
        await store.set(`${movieId}/${chunkIndex}`, bytes.buffer as ArrayBuffer);

        return Response.json({ success: true });
      },
    },
  },
});

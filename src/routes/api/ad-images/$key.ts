import { createFileRoute } from "@tanstack/react-router";
import { getStore } from "@netlify/blobs";

export const Route = createFileRoute("/api/ad-images/$key")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { key } = params;
        const store = getStore("ad-images");
        const data = await store.get(key, { type: "arrayBuffer" });

        if (!data) {
          return new Response("Not found", { status: 404 });
        }

        // Try to detect content type from key or default to jpeg
        const contentType = key.includes("png") ? "image/png" :
          key.includes("webp") ? "image/webp" :
          key.includes("gif") ? "image/gif" : "image/jpeg";

        return new Response(data, {
          headers: {
            "Content-Type": contentType,
            "Cache-Control": "public, max-age=86400",
          },
        });
      },
    },
  },
});

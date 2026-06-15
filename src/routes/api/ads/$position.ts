import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { ads } from "../../../../db/schema.js";
import { getStore } from "@netlify/blobs";
import { eq } from "drizzle-orm";

export const Route = createFileRoute("/api/ads/$position")({
  server: {
    handlers: {
      DELETE: async ({ params }) => {
        const { position } = params;

        const existing = await db.select().from(ads).where(eq(ads.position, position));
        if (!existing.length) {
          return Response.json({ error: "Ad not found" }, { status: 404 });
        }

        const ad = existing[0];
        const store = getStore("ad-images");
        await store.delete(ad.imageKey);
        await db.delete(ads).where(eq(ads.position, position));

        return Response.json({ success: true });
      },
    },
  },
});

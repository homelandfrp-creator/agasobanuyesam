import { createFileRoute } from "@tanstack/react-router";
import { db } from "../../../../db/index.js";
import { ads } from "../../../../db/schema.js";
import { getStore } from "@netlify/blobs";
import { eq } from "drizzle-orm";

export const Route = createFileRoute("/api/ads/")({
  server: {
    handlers: {
      GET: async () => {
        const allAds = await db.select().from(ads);
        return Response.json(allAds);
      },

      POST: async ({ request }) => {
        const body = await request.json() as {
          position: string;
          targetUrl: string;
          imageData: string; // base64
          imageType: string;
        };

        const { position, targetUrl, imageData, imageType } = body;

        if (!position || !targetUrl || !imageData) {
          return Response.json({ error: "Missing required fields" }, { status: 400 });
        }

        // Store image in Blobs
        const binaryStr = atob(imageData);
        const bytes = new Uint8Array(binaryStr.length);
        for (let i = 0; i < binaryStr.length; i++) {
          bytes[i] = binaryStr.charCodeAt(i);
        }

        const store = getStore("ad-images");
        const imageKey = `${position}-${Date.now()}`;
        await store.set(imageKey, bytes.buffer as ArrayBuffer);

        // Upsert ad record (delete existing for position, then insert)
        await db.delete(ads).where(eq(ads.position, position));
        const [ad] = await db.insert(ads).values({
          position,
          targetUrl,
          imageKey,
        }).returning();

        return Response.json({ ...ad, imageType }, { status: 201 });
      },
    },
  },
});

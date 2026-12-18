// Deletes Cloudinary images and videos in CLOUDINARY_FOLDER older than MAX_AGE_MINUTES.
// Uses only Node.js 20+ built-in APIs (zero npm dependencies).

const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
const apiKey = process.env.CLOUDINARY_API_KEY;
const apiSecret = process.env.CLOUDINARY_API_SECRET;
const folder = (process.env.CLOUDINARY_FOLDER || "stormfall_chat").replace(/^\/+|\/+$/g, "");
const maxAgeMs = Math.max(1, Number(process.env.MAX_AGE_MINUTES || 60)) * 60 * 1000;

if (!cloudName || !apiKey || !apiSecret) {
  console.error("Missing required env vars: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET");
  process.exit(1);
}

const authHeader = "Basic " + Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
const baseUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}`;
const cutoff = Date.now() - maxAgeMs;

async function listExpired(resourceType) {
  const expired = [];
  let nextCursor = null;

  do {
    const params = new URLSearchParams({
      prefix: folder ? `${folder}/` : "",
      max_results: "100",
    });
    if (nextCursor) params.set("next_cursor", nextCursor);

    const res = await fetch(`${baseUrl}/resources/${resourceType}/upload?${params}`, {
      headers: { Authorization: authHeader },
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`List ${resourceType} failed (${res.status}): ${body}`);
    }

    const data = await res.json();
    for (const item of data.resources || []) {
      const created = Date.parse(item.created_at);
      if (Number.isFinite(created) && created <= cutoff) {
        expired.push(item.public_id);
      }
    }
    nextCursor = data.next_cursor || null;
  } while (nextCursor);

  return expired;
}

async function deleteBatch(resourceType, publicIds) {
  const params = new URLSearchParams();
  for (const id of publicIds) params.append("public_ids[]", id);

  const res = await fetch(`${baseUrl}/resources/${resourceType}/upload?${params}`, {
    method: "DELETE",
    headers: { Authorization: authHeader },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Delete ${resourceType} failed (${res.status}): ${body}`);
  }

  return res.json();
}

async function run() {
  let totalDeleted = 0;

  for (const type of ["image", "video"]) {
    const expired = await listExpired(type);
    console.log(`[${type}] Found ${expired.length} expired file(s) in "${folder}/"`);

    for (let i = 0; i < expired.length; i += 100) {
      const batch = expired.slice(i, i + 100);
      await deleteBatch(type, batch);
      totalDeleted += batch.length;
      console.log(`[${type}] Deleted batch of ${batch.length}`);
    }
  }

  console.log(`Done. Total deleted: ${totalDeleted}`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});

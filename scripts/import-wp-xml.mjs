import fs from "node:fs";
import path from "node:path";

const XML_PATH = path.resolve("baroqueinvitescom.WordPress.2026-12-17.xml");
const IMAGES_DIR = path.resolve("public/images/wp");
const EXPORT_JSON_PATH = path.resolve("lib/wp-content-export.json");

function extractTag(block, tag) {
  const cdataRe = new RegExp(`<${tag}><!\\[CDATA\\[([\\s\\S]*?)\\]\\]><\\/${tag}>`);
  const cdataMatch = block.match(cdataRe);
  if (cdataMatch) return cdataMatch[1];

  const plainRe = new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`);
  const plainMatch = block.match(plainRe);
  return plainMatch ? plainMatch[1] : "";
}

function toLocalImagePath(url) {
  const uploadsMarker = "/wp-content/uploads/";
  const idx = url.indexOf(uploadsMarker);
  if (idx !== -1) {
    return url.slice(idx + uploadsMarker.length).split("?")[0];
  }
  return path.basename(url.split("?")[0]);
}

async function downloadFile(url, destPath) {
  if (fs.existsSync(destPath)) {
    return { status: "skipped" };
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} for ${url}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(destPath, buf);
  return { status: "downloaded" };
}

async function runPool(items, concurrency, worker) {
  let index = 0;
  const results = [];
  async function next() {
    while (index < items.length) {
      const current = items[index++];
      results.push(await worker(current));
    }
  }
  await Promise.all(Array.from({ length: concurrency }, next));
  return results;
}

async function main() {
  const xml = fs.readFileSync(XML_PATH, "utf8");
  const rawItems = xml.split("<item>").slice(1);

  const attachments = [];
  const pages = [];
  const posts = [];
  const templates = [];

  for (const raw of rawItems) {
    const postType = extractTag(raw, "wp:post_type");
    const id = extractTag(raw, "wp:post_id");
    const title = extractTag(raw, "title");
    const slug = extractTag(raw, "wp:post_name");
    const status = extractTag(raw, "wp:status");

    if (postType === "attachment") {
      const url = extractTag(raw, "wp:attachment_url");
      if (!url) continue;
      const relPath = toLocalImagePath(url);
      attachments.push({
        id,
        title,
        url,
        localPath: `/images/wp/${relPath.replace(/\\/g, "/")}`,
        destPath: path.join(IMAGES_DIR, relPath),
      });
    } else if (postType === "page" || postType === "post" || postType === "elementor_library") {
      const content = extractTag(raw, "content:encoded");
      const entry = { id, title, slug, status, postType, content };
      if (postType === "page") pages.push(entry);
      else if (postType === "post") posts.push(entry);
      else templates.push(entry);
    }
  }

  console.log(`Found ${attachments.length} attachments, ${pages.length} pages, ${posts.length} posts, ${templates.length} templates.`);

  let downloaded = 0;
  let skipped = 0;
  const failed = [];

  await runPool(attachments, 10, async (att) => {
    try {
      const res = await downloadFile(att.url, att.destPath);
      if (res.status === "downloaded") downloaded++;
      else skipped++;
    } catch (err) {
      failed.push({ url: att.url, error: err.message });
    }
  });

  const exportData = {
    exportedAt: new Date().toISOString(),
    counts: {
      attachments: attachments.length,
      downloaded,
      skipped,
      failed: failed.length,
      pages: pages.length,
      posts: posts.length,
      templates: templates.length,
    },
    attachments: attachments.map(({ id, title, url, localPath }) => ({ id, title, url, localPath })),
    pages,
    posts,
    templates,
    failed,
  };

  fs.mkdirSync(path.dirname(EXPORT_JSON_PATH), { recursive: true });
  fs.writeFileSync(EXPORT_JSON_PATH, JSON.stringify(exportData, null, 2), "utf8");

  console.log(`Done! Downloaded: ${downloaded}, Skipped: ${skipped}, Failed: ${failed.length}`);
  console.log(`Exported JSON to: ${EXPORT_JSON_PATH}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

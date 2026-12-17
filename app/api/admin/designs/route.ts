import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { placeholderInvites, placeholderBoxes, type GalleryImage } from "@/lib/placeholder-data";

export interface CustomDesign extends GalleryImage {
  subImages?: string[];
  sizeSpec?: string;
  includeSpec?: string;
  moqSpec?: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "custom-designs.json");
const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");

function isAuthorized(req: NextRequest) {
  const pin = req.headers.get("x-admin-pin") || "";
  const expected = process.env.ADMIN_PASSWORD || "baroque2026";
  return pin === expected;
}

function readCustomDesigns(): Record<string, CustomDesign> {
  try {
    if (!fs.existsSync(DATA_FILE)) return {};
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return {};
  }
}

function writeCustomDesigns(map: Record<string, CustomDesign>) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(map, null, 2), "utf8");
}

export async function GET() {
  const overrides = readCustomDesigns();
  const base = [...placeholderInvites, ...placeholderBoxes];
  const mergedMap = new Map<string, CustomDesign>();

  for (const item of base) {
    mergedMap.set(item._id, overrides[item._id] ? { ...item, ...overrides[item._id] } : item);
  }
  for (const [id, item] of Object.entries(overrides)) {
    if (!mergedMap.has(id)) mergedMap.set(id, item);
  }

  return NextResponse.json({ designs: Array.from(mergedMap.values()) });
}

export async function POST(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  const contentType = req.headers.get("content-type") || "";

  // Handle image file upload
  if (contentType.includes("multipart/form-data")) {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const ext = path.extname(file.name) || ".jpg";
    const safeName = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const targetPath = path.join(UPLOAD_DIR, safeName);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(targetPath, buffer);

    return NextResponse.json({ url: `/uploads/${safeName}` });
  }

  // Handle saving/updating a design
  const body = (await req.json()) as CustomDesign;
  if (!body._id || !body.title) {
    return NextResponse.json({ error: "Missing design ID or title" }, { status: 400 });
  }

  const overrides = readCustomDesigns();
  overrides[body._id] = body;
  writeCustomDesigns(overrides);

  return NextResponse.json({ ok: true, design: body });
}

export async function DELETE(req: NextRequest) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Invalid Admin PIN" }, { status: 401 });
  }

  const { id } = (await req.json()) as { id: string };
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  const overrides = readCustomDesigns();
  delete overrides[id];
  writeCustomDesigns(overrides);

  return NextResponse.json({ ok: true });
}

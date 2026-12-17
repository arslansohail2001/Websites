import PortfolioClient from "./PortfolioClient";
import { placeholderInvites, placeholderBoxes, type GalleryImage } from "@/lib/placeholder-data";
import { slugToCategory } from "@/lib/slug-utils";
import { promises as fs } from "fs";
import path from "path";
import { connection } from "next/server";

export const instant = false;

interface PageProps {
  params: Promise<{ category: string }>;
  searchParams: Promise<{ type?: string }>;
}

export default async function PortfolioCategoryPage({
  params,
  searchParams,
}: PageProps) {
  await connection();
  const { category: slug } = await params;
  const { type: rawType } = await searchParams;
  const type: "invites" | "boxes" = rawType === "boxes" ? "boxes" : "invites";
  const categoryName = slugToCategory(slug);

  let customDesigns: GalleryImage[] = [];
  try {
    const filePath = path.join(process.cwd(), "data", "custom-designs.json");
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw);
    customDesigns = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object"
      ? Object.values(parsed)
      : [];
  } catch {
    customDesigns = [];
  }

  const baseSource = type === "boxes" ? placeholderBoxes : placeholderInvites;
  const mergedMap = new Map<string, GalleryImage>();
  for (const item of baseSource) mergedMap.set(item._id, item);
  for (const item of customDesigns) {
    if (item.galleryType === type) mergedMap.set(item._id, item);
  }
  const allDataSource = Array.from(mergedMap.values());
  const filtered = allDataSource.filter(
    (item) => categoryName.toLowerCase() === "all" || item.category.toLowerCase() === categoryName.toLowerCase()
  );

  const images = filtered.length > 0 ? filtered : allDataSource;

  // Build 24-32 cards for Three.js 3D Arch
  const archCards = images.map((i) => i.imageUrl).filter(Boolean);
  while (archCards.length < 24) {
    for (const item of allDataSource) {
      if (archCards.length >= 24) break;
      archCards.push(item.imageUrl);
    }
  }

  return (
    <PortfolioClient
      category={categoryName}
      type={type}
      images={images}
      archCards={archCards.slice(0, 32)}
    />
  );
}

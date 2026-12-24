import satori, { type SatoriOptions } from "satori";
import { Resvg } from "@resvg/resvg-js";
import { type CollectionEntry } from "astro:content";
import postOgImage from "./og-templates/post";
import siteOgImage from "./og-templates/site";

const FONT = "Bai Jamjuree";
const FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/bai-jamjuree@5.2.5/latin";

const fetchFont = async (weight: 400 | 600) => {
  const url = `${FONT_URL}-${weight}-normal.ttf`;
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font request failed: ${url}`);
  return {
    name: FONT,
    data: await response.arrayBuffer(),
    weight,
    style: "normal" as const,
  };
};

const options: SatoriOptions = {
  width: 1200,
  height: 630,
  embedFont: true,
  fonts: await Promise.all([fetchFont(400), fetchFont(600)]),
};

function svgBufferToPngBuffer(svg: string) {
  const resvg = new Resvg(svg);
  const pngData = resvg.render();
  return pngData.asPng();
}

export async function generateOgImageForPost(post: CollectionEntry<"blog">) {
  const svg = await satori(postOgImage(post), options);
  return svgBufferToPngBuffer(svg);
}

export async function generateOgImageForSite() {
  const svg = await satori(siteOgImage(), options);
  return svgBufferToPngBuffer(svg);
}

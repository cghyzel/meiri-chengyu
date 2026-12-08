// Renders the link-preview image (R-40). Needs a Chinese Kaiti/serif font installed locally; output is committed.
import sharp from "sharp";
await sharp("data/build/og-image.svg").png().toFile("public/og-image.png");
console.log("public/og-image.png written");

/**
 * Central mapping of generated photographic assets and bespoke architectural
 * SVG blueprint keys for secondary halls (F–J).
 * Client-side only — never import image paths inside server.ts.
 */
export const GENERATED_IMAGES: Record<string, string> = {
  hero: '/src/assets/images/hero_ludhiana_factory_1798222912093.jpg',
  steel: '/src/assets/images/cat_steel_metal_1798222912111.jpg',
  bicycle: '/src/assets/images/cat_bicycle_parts_1798222912931.jpg',
  textiles: '/src/assets/images/cat_hosiery_textiles_1798222912470.jpg',
  auto: '/src/assets/images/cat_automotive_cnc_1798222912499.jpg',
  machinery: '/src/assets/images/cat_industrial_machinery_1798222914225.jpg',
};

export function getGeneratedImageUrl(key: string): string | null {
  return GENERATED_IMAGES[key] ?? null;
}

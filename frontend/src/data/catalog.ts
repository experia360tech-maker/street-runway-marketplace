import type { Category, Product } from "@/types";
import { categoryImages, img } from "./images";

/** Marketplace taxonomy used for navigation; product and seller records come from the API. */
export const categories: Category[] = [
  {
    slug: "women",
    name: "Women",
    tagline: "Dresses, co-ords & ethnic edits",
    image: categoryImages.women,
    subcategories: ["Dresses", "Tops", "Blazers", "Ethnic Wear", "Trousers"],
  },
  {
    slug: "men",
    name: "Men",
    tagline: "Shirts, outerwear & streetwear",
    image: categoryImages.men,
    subcategories: ["Shirts", "T-Shirts", "Jackets", "Trousers"],
  },
  {
    slug: "kids",
    name: "Kids",
    tagline: "Playful, soft, made to move",
    image: categoryImages.kids,
    subcategories: ["Co-ord Sets", "Dresses"],
  },
  {
    slug: "footwear",
    name: "Footwear",
    tagline: "Sneakers, heels & loafers",
    image: categoryImages.footwear,
    subcategories: ["Sneakers", "Heels", "Loafers"],
  },
  {
    slug: "accessories",
    name: "Accessories",
    tagline: "Bags, eyewear & watches",
    image: categoryImages.accessories,
    subcategories: ["Bags", "Sunglasses", "Watches"],
  },
  {
    slug: "beauty",
    name: "Beauty",
    tagline: "Lip, fragrance & rituals",
    image: categoryImages.beauty,
    subcategories: ["Lipstick", "Fragrance"],
  },
];

/** Small, local storefront collection used while the marketplace API is offline or empty. */
export const featuredProducts: Product[] = [
  {
    id: "sample-floral-midi", slug: "floral-midi-dress", name: "Floral Midi Dress", brand: "Vogue Threads", vendorId: "sample-vogue", category: "women", subcategory: "Dresses", gender: "women", price: 1999, mrp: 2899, rating: 4.5, reviewCount: 124, images: [img.linenDress], colors: [{ name: "Blush", hex: "#d5b3a4" }], sizes: ["S", "M", "L"], description: "A light, easy floral dress for sunlit days and special plans.", highlights: ["Soft breathable fabric", "Flattering midi length", "Made for everyday wear"], specs: { Material: "Cotton blend", Fit: "Regular" }, tags: ["new", "bestseller"], createdAt: "2026-12-20", popularity: 98, stock: 37,
  },
  {
    id: "sample-classic-shirt", slug: "classic-linen-shirt", name: "Classic Linen Shirt", brand: "StyleCraft", vendorId: "sample-stylecraft", category: "men", subcategory: "Shirts", gender: "men", price: 1499, mrp: 1999, rating: 4.5, reviewCount: 98, images: [img.menLinenShirt], colors: [{ name: "Ink", hex: "#272727" }], sizes: ["S", "M", "L", "XL"], description: "A relaxed linen shirt with a clean shape and natural texture.", highlights: ["Breathable linen blend", "Easy regular fit", "Versatile everyday staple"], specs: { Material: "Linen blend", Fit: "Relaxed" }, tags: ["new", "trending"], createdAt: "2026-12-22", popularity: 94, stock: 56,
  },
  {
    id: "sample-elegant-dress", slug: "elegant-evening-dress", name: "Elegant Dress", brand: "Vogue Threads", vendorId: "sample-vogue", category: "women", subcategory: "Dresses", gender: "women", price: 2399, mrp: 2999, rating: 4.6, reviewCount: 76, images: [img.blackBlazer], colors: [{ name: "Wine", hex: "#762d3d" }], sizes: ["S", "M", "L"], description: "An effortless statement dress finished in a rich evening shade.", highlights: ["Soft drape", "Thoughtful tailoring", "Day-to-evening styling"], specs: { Material: "Viscose blend", Fit: "Regular" }, tags: ["bestseller"], createdAt: "2026-11-28", popularity: 91, stock: 36,
  },
  {
    id: "sample-sweatshirt", slug: "everyday-sweatshirt", name: "Everyday Sweatshirt", brand: "North Studio", vendorId: "sample-north", category: "men", subcategory: "Tops", gender: "men", price: 1799, mrp: 2999, rating: 4.4, reviewCount: 112, images: [img.menGraphicTee], colors: [{ name: "Oat", hex: "#d7c9b8" }], sizes: ["S", "M", "L", "XL"], description: "A soft layer with an easy fit for cooler everyday looks.", highlights: ["Soft-touch cotton", "Comfortable relaxed fit", "Easy to layer"], specs: { Material: "Cotton fleece", Fit: "Relaxed" }, tags: ["new", "sale"], createdAt: "2026-12-24", popularity: 89, stock: 42,
  },
  {
    id: "sample-ivory-kurta", slug: "ivory-embroidered-kurta", name: "Ivory Embroidered Kurta", brand: "Aangan Studio", vendorId: "sample-aangan", category: "women", subcategory: "Ethnic Wear", gender: "women", price: 2899, mrp: 3499, rating: 4.7, reviewCount: 64, images: [img.ivoryKurta], colors: [{ name: "Ivory", hex: "#eee7d9" }], sizes: ["S", "M", "L"], description: "An elegant embroidered kurta with a soft, graceful finish.", highlights: ["Artisan-inspired detailing", "Soft lining", "Made for celebrations"], specs: { Material: "Cotton silk", Fit: "Regular" }, tags: ["bestseller"], createdAt: "2026-11-10", popularity: 86, stock: 24,
  },
  {
    id: "sample-satin-cami", slug: "satin-cami-top", name: "Satin Cami Top", brand: "Studio Noor", vendorId: "sample-noor", category: "women", subcategory: "Tops", gender: "women", price: 1299, mrp: 1799, rating: 4.3, reviewCount: 51, images: [img.satinCami], colors: [{ name: "Sand", hex: "#c6a78f" }], sizes: ["S", "M", "L"], description: "A fluid satin top that slips easily into your day-to-night wardrobe.", highlights: ["Smooth satin finish", "Adjustable straps", "Layering essential"], specs: { Material: "Satin", Fit: "Easy" }, tags: ["new", "sale"], createdAt: "2026-12-18", popularity: 80, stock: 19,
  },
  {
    id: "sample-tote", slug: "everyday-leather-tote", name: "Everyday Leather Tote", brand: "Carrywell", vendorId: "sample-carrywell", category: "accessories", subcategory: "Bags", gender: "unisex", price: 2599, mrp: 3299, rating: 4.6, reviewCount: 43, images: [img.leatherTote], colors: [{ name: "Tan", hex: "#9c6845" }], sizes: [], description: "A roomy everyday carryall in a warm, versatile finish.", highlights: ["Spacious interior", "Secure inner pocket", "Comfortable shoulder straps"], specs: { Material: "Vegan leather", Closure: "Zip" }, tags: ["trending"], createdAt: "2026-12-02", popularity: 78, stock: 31,
  },
  {
    id: "sample-sneakers", slug: "city-court-sneakers", name: "City Court Sneakers", brand: "Common Ground", vendorId: "sample-ground", category: "footwear", subcategory: "Sneakers", gender: "unisex", price: 2199, mrp: 2799, rating: 4.4, reviewCount: 58, images: [img.sneakers], colors: [{ name: "White", hex: "#f5f2ed" }], sizes: ["6", "7", "8", "9"], description: "Minimal court sneakers built for comfortable city days.", highlights: ["Cushioned footbed", "Lightweight sole", "Easy to style"], specs: { Material: "Textile and synthetic", Sole: "Rubber" }, tags: ["new"], createdAt: "2026-12-21", popularity: 74, stock: 28,
  },
];

import type { Category } from "@/types";
import { categoryImages } from "./images";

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

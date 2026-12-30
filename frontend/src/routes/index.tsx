import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  Award,
  Check,
  ChevronDown,
  CreditCard,
  Facebook,
  Heart,
  Instagram,
  Mail,
  Menu,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  Shirt,
  Snowflake,
  SlidersHorizontal,
  Sparkles,
  Star,
  Truck,
  UserRound,
  Youtube,
  X,
} from "lucide-react";
import { img, marketingImages } from "@/data/images";
import { categories as storefrontCategories, featuredProducts } from "@/data/catalog";
import { BrandLogo } from "@/components/brand-logo";
import type { Category, Product } from "@/types";
import { services } from "@/lib/api";
import { getApiPanel, getApiToken } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Street Runway" },
      {
        name: "description",
        content: "Shop independent Indian fashion labels, thoughtfully curated for every day.",
      },
    ],
  }),
  component: Index,
});

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const homeCategoryTiles = [
  { name: "Women", image: img.linenDress, filter: "Women" },
  { name: "Men", image: img.menLinenShirt, filter: "Men" },
  { name: "Casual Wear", image: img.blackBlazer, filter: "All" },
  { name: "Winter Wear", image: img.menBomber, filter: "All" },
  { name: "Ethnic Wear", image: img.ivoryKurta, filter: "Women" },
  { name: "Accessories & Footwear", image: "", filter: "Accessories" },
];

function mapProduct(value: unknown): Product | null {
  if (typeof value !== "object" || value === null) return null;
  const row = value as Record<string, unknown>;
  const name = String(row["name"] ?? "").trim();
  const price = Number(row["price"]);
  if (!name || !Number.isFinite(price)) return null;
  const imagesValue = row["images"] ?? row["image"] ?? row["primary_image_url"];
  const images = Array.isArray(imagesValue)
    ? imagesValue.map(String)
    : typeof imagesValue === "string"
      ? [imagesValue]
      : [];
  const categoryData = row["category"];
  const categoryRecord =
    typeof categoryData === "object" && categoryData !== null
      ? (categoryData as Record<string, unknown>)
      : undefined;
  const vendorData = row["vendor"];
  const vendorRecord =
    typeof vendorData === "object" && vendorData !== null
      ? (vendorData as Record<string, unknown>)
      : undefined;
  const category = String(
    categoryRecord?.["slug"] ?? categoryRecord?.["name"] ?? categoryData ?? "",
  ).toLowerCase();
  if (!category) return null;
  const normalizedCategory = category as Product["category"];
  return {
    id: String(row["id"]),
    slug: String(row["slug"] ?? row["id"]),
    name,
    brand: String(
      row["brand"] ??
        vendorRecord?.["business_name"] ??
        vendorRecord?.["store_name"] ??
        vendorRecord?.["name"] ??
        "",
    ),
    vendorId: String(row["vendor_id"] ?? vendorRecord?.["id"] ?? ""),
    category: normalizedCategory,
    subcategory: String(row["subcategory"] ?? ""),
    gender: String(row["gender"] ?? normalizedCategory) as Product["gender"],
    price,
    mrp: Number(row["mrp"] ?? row["compare_at_price"] ?? price),
    rating: Number(row["rating"] ?? 0),
    reviewCount: Number(row["review_count"] ?? row["reviews_count"] ?? 0),
    images,
    colors: Array.isArray(row["colors"])
      ? row["colors"].map((color) =>
          typeof color === "string"
            ? { name: color, hex: "" }
            : (color as Product["colors"][number]),
        )
      : row["variant_color"]
        ? [{ name: String(row["variant_color"]), hex: "" }]
        : [],
    sizes: Array.isArray(row["sizes"])
      ? row["sizes"].map(String)
      : row["variant_size"]
        ? [String(row["variant_size"])]
        : [],
    description: String(row["description"] ?? ""),
    highlights: Array.isArray(row["highlights"]) ? row["highlights"].map(String) : [],
    specs:
      typeof row["specs"] === "object" && row["specs"] !== null
        ? (row["specs"] as Record<string, string>)
        : {},
    tags: [
      ...(Array.isArray(row["tags"]) ? (row["tags"] as Product["tags"]) : []),
      ...(row["is_new"] === true ? ["new" as const] : []),
    ],
    createdAt: String(row["created_at"] ?? ""),
    popularity: Number(row["popularity"] ?? 0),
    ...(row["stock"] == null ? {} : { stock: Number(row["stock"]) }),
    ...(row["in_stock"] == null && row["stock"] == null
      ? {}
      : { inStock: Boolean(row["in_stock"] ?? Number(row["stock"] ?? 0) > 0) }),
    ...(Array.isArray(row["variants"])
      ? {
          variants: row["variants"]
            .map(mapProduct)
            .filter((item): item is Product => item !== null),
        }
      : {}),
  };
}
function mapCart(value: unknown, catalog: Product[]) {
  const envelope = value as { data?: { items?: unknown[] } };
  const items = envelope?.data?.items ?? [];
  return items.flatMap((raw) => {
    if (!raw || typeof raw !== "object") return [];
    const row = raw as Record<string, unknown>;
    const product =
      mapProduct(row["product"]) ?? catalog.find((p) => p.id === String(row["product_id"]));
    return product
      ? [{ product, qty: Number(row["quantity"] ?? 1), cartItemId: String(row["id"]) }]
      : [];
  });
}

function Index() {
  const [categories, setCategories] = useState<Category[]>(storefrontCategories);
  const [products, setProducts] = useState<Product[]>(featuredProducts);
  const [latest, setLatest] = useState<Product[]>(featuredProducts.slice(0, 4));
  const [productsLoading, setProductsLoading] = useState(false);
  const [productsError, setProductsError] = useState("");
  const [category, setCategory] = useState("All");
  const [query, setQuery] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);
  const [hasMoreProducts, setHasMoreProducts] = useState(false);
  const [productCount, setProductCount] = useState(featuredProducts.length);
  const [saleOnly, setSaleOnly] = useState(false);
  const [selected, setSelected] = useState<Product | null>(null);
  const [cart, setCart] = useState<{ product: Product; qty: number; cartItemId?: string }[]>(() => {
    try {
      return typeof window === "undefined"
        ? []
        : JSON.parse(localStorage.getItem("modora-cart") || "[]");
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      return typeof window === "undefined"
        ? []
        : JSON.parse(localStorage.getItem("modora-wishlist") || "[]");
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [toast, setToast] = useState("");
  const toastTimeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(toastTimeout.current), []);
  useEffect(() => {
    let active = true;
    services.categories
      .list<unknown>()
      .then((response) => {
        const payload = response as { data?: unknown[] };
        const flatten = (entries: unknown[]): Category[] =>
          entries.flatMap((entry) => {
            if (!entry || typeof entry !== "object") return [];
            const row = entry as Record<string, unknown>;
            const slug = String(row["slug"] ?? "");
            const children = Array.isArray(row["children"]) ? flatten(row["children"]) : [];
            const image = typeof row["image"] === "string" ? row["image"] : "";
            return slug
              ? [
                  {
                    slug: slug as Category["slug"],
                    name: String(row["name"] ?? slug),
                    tagline: String(row["description"] ?? ""),
                    image,
                    subcategories: children.map((child) => child.name),
                  },
                  ...children,
                ]
              : children;
          });
        const remote = flatten(payload.data ?? (Array.isArray(response) ? response : []));
        if (active) setCategories(remote.length ? remote : storefrontCategories);
      })
      .catch(() => {
        if (active) setCategories(storefrontCategories);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSearchQuery(query.trim());
      setPage(1);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [query]);
  useEffect(() => {
    let active = true;
    setProductsLoading(true);
    if (page === 1) setProductsError("");
    services.products
      .list<unknown>({
        per_page: 24,
        page,
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(category !== "All" ? { category: category.toLowerCase() } : {}),
        ...(sort !== "featured"
          ? {
              sort:
                sort === "price-low"
                  ? "price_asc"
                  : sort === "price-high"
                    ? "price_desc"
                    : "rating",
            }
          : {}),
      })
      .then((response) => {
        const envelope = response as {
          data?: unknown[];
          meta?: { current_page?: number; last_page?: number; total?: number };
          links?: { next?: string | null };
        };
        const rows = Array.isArray(response) ? response : envelope?.data;
        if (!Array.isArray(rows))
          throw new Error("The products API returned an unexpected response.");
        const mapped = rows
          .map(mapProduct)
          .filter((product): product is Product => product !== null);
        if (active) {
          setProducts((current) => {
            const next = page === 1 ? mapped : [...current, ...mapped];
            return next.length ? next : featuredProducts;
          });
          const currentPage = envelope?.meta?.current_page ?? page;
          setHasMoreProducts(
            envelope?.meta?.last_page != null
              ? currentPage < envelope.meta.last_page
              : envelope?.links?.next != null || mapped.length === 24,
          );
          if (page === 1) setProductCount(envelope?.meta?.total ?? mapped.length);
          if (page === 1 && getApiToken() && getApiPanel() === "website") {
            void services.cart
              .get<unknown>()
              .then((remote) => setCart(mapCart(remote, mapped.length ? mapped : featuredProducts)))
              .catch(() => undefined);
          }
          setCart((current) => {
            const availableProducts = mapped.length ? mapped : featuredProducts;
            return current.map((item) => {
              const product = availableProducts.find(
                (candidate) => candidate.id === item.product.id,
              );
              return product
                ? {
                      product,
                      qty: item.qty,
                      ...(item.cartItemId ? { cartItemId: item.cartItemId } : {}),
                    }
                : item;
            });
          });
          setWishlist((current) => {
            const fresh = current.filter((id) =>
              (mapped.length ? mapped : featuredProducts).some((product) => product.id === id),
            );
            localStorage.setItem("modora-wishlist", JSON.stringify(fresh));
            return fresh;
          });
        }
      })
      .catch((error: unknown) => {
        if (active) {
          if (page === 1) setProducts(featuredProducts);
          setProductsError(error instanceof Error ? error.message : "");
          setHasMoreProducts(false);
        }
      })
      .finally(() => {
        if (active) setProductsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [category, page, searchQuery, sort]);
  useEffect(() => {
    let active = true;
    services.products
      .latest<unknown>({ per_page: 8 })
      .then((response) => {
        const payload = response as { data?: unknown[] };
        const remote = (payload.data ?? []).map(mapProduct).filter((p): p is Product => p !== null);
        if (active) setLatest(remote.length ? remote : featuredProducts.slice(0, 4));
      })
      .catch(() => {
        if (active) setLatest(featuredProducts.slice(0, 4));
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    if (!getApiToken() || getApiPanel() !== "website") return;
    services.wishlist
      .ids<unknown>()
      .then((response) => {
        const payload = response as { data?: unknown[] };
        const ids = (payload.data ?? []).map(String);
        setWishlist(ids);
        localStorage.setItem("modora-wishlist", JSON.stringify(ids));
      })
      .catch(() => undefined);
  }, []);
  const filtered = useMemo(() => {
    let list = products.filter(
      (p) =>
        (category === "All" || p.category === category.toLowerCase()) &&
        (!saleOnly || p.tags.includes("sale")) &&
        (!query ||
          `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(query.toLowerCase())),
    );
    if (sort === "price-low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "price-high") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [category, products, query, saleOnly, sort]);
  const total = cart.reduce((sum, item) => sum + item.product.price * item.qty, 0);
  useEffect(() => {
    localStorage.removeItem("sr-cart");
    localStorage.removeItem("sr-wishlist");
    localStorage.setItem("modora-cart", JSON.stringify(cart));
  }, [cart]);
  const notify = (message: string) => {
    window.clearTimeout(toastTimeout.current);
    setToast(message);
    toastTimeout.current = window.setTimeout(() => setToast(""), 3000);
  };
  const showAllProducts = (nextCategory = "All") => {
    setPage(1);
    setCategory(nextCategory);
    const catalog = document.querySelector<HTMLDetailsElement>("#products");
    if (catalog) {
      catalog.open = true;
      window.setTimeout(() => catalog.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    }
  };
  const showAllProducts = (nextCategory = "All") => {
    setCategory(nextCategory);
    const catalog = document.querySelector<HTMLDetailsElement>("#products");
    if (catalog) {
      catalog.open = true;
      window.setTimeout(() => catalog.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    }
  };
  const addCart = (product: Product, quantity = 1) => {
    if (getApiToken() && getApiPanel() === "website") {
      void services.cart
        .add(product.id, quantity)
        .then(async () => {
          const response = await services.cart.get<unknown>();
          setCart(mapCart(response, products));
          setCartOpen(true);
        })
        .catch((error) =>
          notify(error instanceof Error ? error.message : "Could not update cart."),
        );
      return;
    }
    setCart((items) => {
      const found = items.find((x) => x.product.id === product.id);
      return found
        ? items.map((x) => (x.product.id === product.id ? { ...x, qty: x.qty + quantity } : x))
        : [...items, { product, qty: quantity }];
    });
    setCartOpen(true);
  };
  const refreshRemoteCart = async () =>
    setCart(mapCart(await services.cart.get<unknown>(), products));
  const changeQuantity = (
    item: { product: Product; qty: number; cartItemId?: string },
    quantity: number,
  ) => {
    if (item.cartItemId && getApiToken() && getApiPanel() === "website") {
      void services.cart
        .update(item.cartItemId, quantity)
        .then(refreshRemoteCart)
        .catch((error) =>
          notify(error instanceof Error ? error.message : "Could not update cart."),
        );
    } else
      setCart((items) =>
        items.map((x) =>
          x.product.id === item.product.id ? { ...x, qty: Math.max(1, quantity) } : x,
        ),
      );
  };
  const removeCartItem = (item: { product: Product; qty: number; cartItemId?: string }) => {
    if (item.cartItemId && getApiToken() && getApiPanel() === "website") {
      void services.cart
        .remove(item.cartItemId)
        .then(refreshRemoteCart)
        .catch((error) =>
          notify(error instanceof Error ? error.message : "Could not remove cart item."),
        );
    } else setCart((items) => items.filter((x) => x.product.id !== item.product.id));
  };
  const toggleWish = (productId: string) => {
    if (getApiToken() && getApiPanel() === "website") {
      const wished = wishlist.includes(productId);
      void (wished ? services.wishlist.remove(productId) : services.wishlist.add(productId))
        .then(() =>
          setWishlist((current) => {
            const next = wished ? current.filter((x) => x !== productId) : [...current, productId];
            localStorage.setItem("modora-wishlist", JSON.stringify(next));
            return next;
          }),
        )
        .catch((error) =>
          notify(error instanceof Error ? error.message : "Could not update wishlist."),
        );
      return;
    }
    setWishlist((current) => {
      const next = current.includes(productId)
        ? current.filter((x) => x !== productId)
        : [...current, productId];
      localStorage.setItem("modora-wishlist", JSON.stringify(next));
      return next;
    });
  };
  const openProduct = async (product: Product) => {
    setSelected(product);
    try {
      const detail = mapProduct(unwrapProduct(await services.products.show<unknown>(product.slug)));
      if (detail) setSelected(detail);
    } catch (error) {
      notify(error instanceof Error ? error.message : "Could not load product details.");
    }
    if (getApiToken() && getApiPanel() === "website")
      void services.recentlyViewed.add(product.id).catch(() => undefined);
  };

  function unwrapProduct(value: unknown): unknown {
    return value && typeof value === "object" && "data" in value
      ? (value as { data: unknown }).data
      : value;
  }

  return (
    <div className="shop-shell">
      <div className="announcement">
        <span className="announcement-offer"><Truck size={13} /> Free Shipping on orders above ₹999</span>
        <span className="announcement-links">
          <Link to="/portal/$page" params={{ page: "orders" }}>Track Order</Link><i />
          <Link to="/portal/$page" params={{ page: "info" }}>Help</Link><i />
          <Link to="/portal/$page" params={{ page: "info" }}>Contact</Link><i />
          <Link to="/portal/$page" params={{ page: "info" }}>Store Locator</Link>
        </span>
      </div>
      <header className="site-header">
        <button
          className="icon-button mobile-only"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Open menu"
        >
          <Menu size={21} />
        </button>
        <BrandLogo className="site-brand" tagline />
        <nav className={mobileMenu ? "main-nav open" : "main-nav"}>
          <button onClick={() => { setPage(1); setCategory("All"); setMobileMenu(false); document.querySelector("#new-arrivals")?.scrollIntoView({ behavior: "smooth" }); }}>New Arrivals</button>
          <button onClick={() => { setMobileMenu(false); showAllProducts(); }}>Shop</button>
          <button onClick={() => { setMobileMenu(false); showAllProducts("Women"); }}>Women</button>
          <button onClick={() => { setMobileMenu(false); showAllProducts("Men"); }}>Men</button>
          <button onClick={() => { setPage(1); setSort("rating"); setMobileMenu(false); document.querySelector("#new-arrivals")?.scrollIntoView({ behavior: "smooth" }); }}>Trending</button>
          <button onClick={() => { setPage(1); setCategory("All"); setMobileMenu(false); document.querySelector("#categories")?.scrollIntoView({ behavior: "smooth" }); }}>Collections</button>
          <button
            className="nav-sale"
            onClick={() => {
              setSaleOnly(true);
              showAllProducts();
            }}
          >
            Sale
          </button>
          <Link className="mobile-seller-login" to="/vendor">
            Seller sign in
          </Link>
        </nav>
        <div className="header-actions">
          <label className="search-box">
            <Search size={16} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search latest fashion trends..."
            />
            <kbd>⌘ K</kbd>
          </label>
          <Link className="seller-header-link" to="/portal/$page" params={{ page: "vendor-apply" }}>
            Sell with us
          </Link>
          <Link className="seller-signin-link" to="/vendor">
            Seller sign in
          </Link>
          <Link
            className="icon-button"
            aria-label="Account"
            to="/portal/$page"
            params={{ page: getApiToken() && getApiPanel() === "website" ? "account" : "login" }}
          >
            <UserRound size={19} />
          </Link>
          <Link
            className="icon-button"
            aria-label="Wishlist"
            to="/portal/$page"
            params={{ page: "wishlist" }}
          >
            <Heart size={20} />
            <sup>{wishlist.length}</sup>
          </Link>
          <button className="icon-button" aria-label="Cart" onClick={() => setCartOpen(true)}>
            <ShoppingBag size={20} />
            <sup>{cart.reduce((n, x) => n + x.qty, 0)}</sup>
          </button>
        </div>
      </header>

      <main id="top">
        <section className="hero home-hero">
          <div className="home-hero-main">
            <img src={marketingImages.hero} alt="Models wearing the new season collection" fetchPriority="high" />
            <div className="hero-shade" />
            <div className="hero-copy">
              <span className="eyebrow light">NEW SEASON COLLECTION</span>
              <h1>Define Your Style<br /><em>Dress Better,<br />Live Happier.</em></h1>
              <p>Trendy, high-quality styles curated for everyday<br className="desktop-break" /> elegance. Discover the new collection.</p>
              <button className="button button-light" onClick={() => document.querySelector("#new-arrivals")?.scrollIntoView({ behavior: "smooth" })}>
                Explore New Arrivals <ArrowRight size={15} />
              </button>
            </div>
            <div className="hero-count"><b>01</b><span /> 03</div>
          </div>
          <div className="home-hero-side">
            <div className="home-hero-men"><img src={img.menLinenShirt} alt="Men's new season style" /></div>
            <div className="home-hero-trend">
              <img src={img.linenDress} alt="Seasonal women's fashion" />
              <div><b>Trending Now:<br />Seasonal Favorites</b><span>Coordinated '20s Styling</span></div>
            </div>
          </div>
        </section>

        <section className="trust-strip">
          <span><Truck size={16} /> Free Delivery above ₹999</span>
          <span><RotateCcw size={16} /> Easy 15-Day Returns</span>
          <span><Award size={16} /> 100% Premium Quality</span>
          <span><CreditCard size={16} /> Secure Indian Payments</span>
        </section>

        <section className="section categories-section" id="categories">
          <div className="section-heading">
            <div>
              <span className="eyebrow">FIND YOUR FEEL</span>
              <h2>
                Browse by <em>Aesthetic</em>
              </h2>
            </div>
            <button
              className="text-link"
              onClick={() => showAllProducts()}
            >
              View everything <ArrowRight size={15} />
            </button>
          </div>
          <div className="category-grid">
            {homeCategoryTiles.map((c) => (
              <button
                className={c.image ? "category-tile" : "category-tile category-tile-featured"}
                key={c.name}
                onClick={() => {
                  showAllProducts(c.filter);
                }}
              >
                {c.image ? <img src={c.image} alt="" loading="lazy" decoding="async" /> : <span className="category-image-empty" />}
                <span className="category-title">
                  {c.name}
                  <ArrowRight size={17} />
                </span>
              </button>
            ))}
          </div>
        </section>

        {latest.length > 0 && (
          <section className="section products-section arrivals-section" id="new-arrivals">
            <div className="section-heading">
              <div>
                <h2>
                  New Arrivals <span className="home-heading-dot">•</span> <em>Fresh Styles, New You</em>
                </h2>
              </div>
              <button className="text-link" onClick={() => showAllProducts()}>View All <ArrowRight size={14} /></button>
            </div>
            <div className="product-grid">
              {latest.slice(0, 4).map((p) => (
                <ProductCard
                  key={`latest-${p.id}`}
                  product={p}
                  wished={wishlist.includes(p.id)}
                  onWish={() => toggleWish(p.id)}
                  onOpen={() => void openProduct(p)}
                  onAdd={() => addCart(p)}
                  compact
                />
              ))}
            </div>
          </section>
        )}

        <details className="catalog-details" id="products">
          <summary className="sr-only">Browse the complete product collection</summary>
        <section className="section products-section catalog-content">
          <div className="section-heading">
            <div>
              <span className="eyebrow">MARKETPLACE PRODUCTS</span>
              <h2>
                {saleOnly ? "Sale " : category === "All" ? "Shop the " : `${category} `}
                <em>{saleOnly ? "products" : "collection"}</em>
              </h2>
              <p className="section-subtitle">Products available from the connected marketplace.</p>
            </div>
          </div>
          <div className="product-toolbar">
            <div className="filter-chips">
              <button
                className={category === "All" ? "chip active" : "chip"}
                onClick={() => { setPage(1); setCategory("All"); }}
              >
                All pieces <span>{productCount}</span>
              </button>
              {categories.map((c) => (
                <button
                  className={category === c.name ? "chip active" : "chip"}
                  key={c.slug}
                  onClick={() => { setPage(1); setCategory(c.name); }}
                >
                  {c.name}
                </button>
              ))}
              <button
                className={saleOnly ? "chip sale-chip active" : "chip sale-chip"}
                onClick={() => { setPage(1); setSaleOnly(!saleOnly); }}
              >
                On sale
              </button>
            </div>
            <label className="sort-select">
              <SlidersHorizontal size={15} />
              <select value={sort} onChange={(e) => { setPage(1); setSort(e.target.value); }}>
                <option value="featured">Featured</option>
                <option value="price-low">Price: low to high</option>
                <option value="price-high">Price: high to low</option>
                <option value="rating">Top rated</option>
              </select>
              <ChevronDown size={14} />
            </label>
          </div>
          {productsLoading && page === 1 ? (
            <div className="empty-state">Loading products…</div>
          ) : productsError && page === 1 ? (
            <div className="empty-state">Products are unavailable right now. {productsError}</div>
          ) : (
            <>
              {productsError && <div className="empty-state" role="status">{productsError}</div>}
              <div className="product-grid">
                {filtered.slice(0, page * 24).map((p) => (
                  <ProductCard
                    key={p.id}
                    product={p}
                    wished={wishlist.includes(p.id)}
                    onWish={() => toggleWish(p.id)}
                    onOpen={() => void openProduct(p)}
                    onAdd={() => addCart(p)}
                  />
                ))}
              </div>
              {filtered.length === 0 && (
                <div className="empty-state">No products are available for this selection.</div>
              )}
            </>
          )}
          {hasMoreProducts && (
            <button
              className="button button-outline load-more"
              disabled={productsLoading}
              onClick={() => setPage((current) => current + 1)}
            >
              {productsLoading ? "Loading…" : "Discover more"} <ArrowDown size={15} />
            </button>
          )}
        </section>
        </details>

        <section className="home-editorial-grid">
          <button className="lookbook-tile" onClick={() => showAllProducts("Women")}>
            <img src={img.linenDress} alt="Autumn and winter fashion edit" />
            <span className="lookbook-shade" />
            <span className="lookbook-copy"><b>The Autumn/Winter Edit</b><small>— curated effortless looks for the modern wardrobe.</small><i>Shop the Lookbook <ArrowRight size={13} /></i></span>
          </button>
          <div className="promo-stack">
            <button className="promo-tile sale-promo" onClick={() => { setSaleOnly(true); showAllProducts(); }}>
              <b>FLAT 40% OFF</b><span>— On All Fashion</span><i>Shop the Sale <ArrowRight size={13} /></i>
            </button>
            <button className="promo-tile casual-promo" onClick={() => showAllProducts("Men")}>
              <b>STREET CASUALS</b><span>Elevate your daily rotation</span>
            </button>
          </div>
          <div className="home-community">
            <div className="community-heading"><b>CUSTOMER FAVORITES / BESTSELLERS</b><button onClick={() => showAllProducts()}>View all <ArrowRight size={13} /></button></div>
            <div className="favorite-mini-grid">
              {featuredProducts.slice(0, 4).map((product, i) => (
                <button className="favorite-mini" key={`favorite-${product.id}`} onClick={() => void openProduct(product)}>
                  <span className="mini-badge">{i === 1 ? "Best Seller" : "Bestseller"}</span>
                  <img src={product.images[0]} alt={product.name} />
                  <b>{product.name}</b><span><Star size={11} fill="currentColor" /> {product.rating} ({product.reviewCount})</span>
                </button>
              ))}
            </div>
            <div className="community-heading instagram-heading"><b>INSTAGRAM / COMMUNITY STYLE</b></div>
            <div className="community-strip">
              {[img.linenDress, img.menLinenShirt, img.blackBlazer, img.menBomber, img.ivoryKurta].map((photo, i) => (
                <div className="community-photo" key={photo + i}><img src={photo} alt="StreetRunway community style" /><span><Instagram size={11} /> @streetrunway</span></div>
              ))}
            </div>
          </div>
        </section>

        <section className="newsletter">
          <div className="newsletter-icon"><Mail size={34} /></div>
          <div className="newsletter-copy"><h2>Join Our Runway Club</h2><p>Get 10% off your first order &amp; exclusive fashion updates.</p></div>
          <form className="newsletter-signup" onSubmit={(event) => { event.preventDefault(); notify("Thanks for joining our Runway Club!"); }}>
            <label className="sr-only" htmlFor="newsletter-email">Enter your email address</label>
            <input id="newsletter-email" type="email" required placeholder="Enter your email address" />
            <button type="submit">Subscribe</button>
          </form>
        </section>
      </main>

      <footer className="site-footer">
        <div className="footer-top">
          <div className="footer-brand">
            <BrandLogo className="footer-wordmark" />
            <p>
              A more thoughtful way to get dressed.
              <br />
              Independent Indian labels, all in one place.
            </p>
          </div>
          <div>
            <b>EXPLORE</b>
            <a href="#new-arrivals">Women</a>
            <a href="#new-arrivals">Men</a>
            <a href="#new-arrivals">Kids</a>
            <a href="#new-arrivals">New arrivals</a>
            <a href="#new-arrivals">Sale edit</a>
            <Link to="/portal/$page" params={{ page: "vendor-apply" }}>
              Sell with us
            </Link>
          </div>
          <div>
            <b>HERE TO HELP</b>
            <Link to="/portal/$page" params={{ page: "info" }}>
              Shipping & returns
            </Link>
            <Link to="/portal/$page" params={{ page: "info" }}>
              Size guide
            </Link>
            <Link to="/portal/$page" params={{ page: "info" }}>
              FAQs
            </Link>
            <Link to="/portal/$page" params={{ page: "info" }}>
              Contact us
            </Link>
            <Link to="/portal/$page" params={{ page: "orders" }}>
              Track your order
            </Link>
            <Link to="/portal/$page" params={{ page: "account" }}>
              My account
            </Link>
          </div>
          <div className="footer-social">
            <b>STAY CONNECTED</b>
            <div className="social-links"><a aria-label="Instagram" href="https://instagram.com"><Instagram size={15} /></a><a aria-label="Facebook" href="https://facebook.com"><Facebook size={15} /></a><a aria-label="YouTube" href="https://youtube.com"><Youtube size={15} /></a><a aria-label="Pinterest" href="https://pinterest.com">P</a></div>
            <a className="app-store-badge" href="#footer"><span>Download on the</span><b>App Store</b></a>
          </div>
        </div>
        <div className="footer-bottom" id="footer">
          <span>© 2026 Street Runway.</span>
          <span>
            <Link to="/portal/$page" params={{ page: "info" }}>
              Privacy
            </Link>
            <Link to="/portal/$page" params={{ page: "info" }}>
              Terms
            </Link>
          </span>
          <span>INR ₹ &nbsp;·&nbsp; India</span>
        </div>
      </footer>

      {selected && (
        <ProductModal
          product={selected}
          onClose={() => setSelected(null)}
          onSelect={(item) => void openProduct(item)}
          onAdd={(item, quantity) => {
            addCart(item, quantity);
            setSelected(null);
          }}
          wishedIds={wishlist}
          onWish={toggleWish}
        />
      )}
      {cartOpen && (
        <div className="drawer-backdrop" onClick={() => setCartOpen(false)}>
          <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-head">
              <div>
                <span className="eyebrow">YOUR SELECTION</span>
                <h2>
                  Shopping bag <span>({cart.reduce((n, x) => n + x.qty, 0)})</span>
                </h2>
              </div>
              <button className="icon-button" onClick={() => setCartOpen(false)}>
                <X />
              </button>
            </div>
            {cart.length === 0 ? (
              <div className="cart-empty">
                <ShoppingBag size={30} />
                <h3>Your bag is empty.</h3>
                <button className="button button-dark" onClick={() => setCartOpen(false)}>
                  Explore products
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.product.id}>
                      <img src={item.product.images[0]} alt="" />
                      <div className="cart-item-info">
                        <small>{item.product.brand}</small>
                        <b>{item.product.name}</b>
                        <span>{money(item.product.price)}</span>
                        <div className="qty-control">
                          <button onClick={() => changeQuantity(item, item.qty - 1)}>
                            <Minus size={12} />
                          </button>
                          {item.qty}
                          <button onClick={() => changeQuantity(item, item.qty + 1)}>
                            <Plus size={12} />
                          </button>
                        </div>
                      </div>
                      <button className="remove-item" onClick={() => removeCartItem(item)}>
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <b>{money(total)}</b>
                  </div>
                  <Link
                    className="button button-dark full"
                    to="/portal/$page"
                    params={{ page: "checkout" }}
                    onClick={() => setCartOpen(false)}
                  >
                    Continue to checkout <ArrowRight size={16} />
                  </Link>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
      {toast && (
        <div className="toast">
          <Check size={15} />
          {toast}
        </div>
      )}
    </div>
  );
}

function ProductCard({
  product,
  wished,
  onWish,
  onOpen,
  onAdd,
  compact = false,
}: {
  product: Product;
  wished: boolean;
  onWish: () => void;
  onOpen: () => void;
  onAdd: () => void;
  compact?: boolean;
}) {
  const discount =
    product.mrp > product.price ? Math.round((1 - product.price / product.mrp) * 100) : 0;
  return (
    <article className={compact ? "product-card product-card-compact" : "product-card"}>
      <div className="product-image-wrap">
        <button className="product-image" onClick={onOpen}>
          <img src={product.images[0]} alt={product.name} loading="lazy" decoding="async" />
        </button>
        <div className="product-badges">
          {product.tags.includes("new") && <span className="badge-new">NEW</span>}
          {discount > 0 && <span className="badge-sale">-{discount}%</span>}
        </div>
        <button
          className={wished ? "wish-button wished" : "wish-button"}
          onClick={onWish}
          aria-label="Save to wishlist"
        >
          <Heart size={17} fill={wished ? "currentColor" : "none"} />
        </button>
        <button className="quick-add" aria-label={`Add ${product.name} to bag`} disabled={product.inStock === false} onClick={onAdd}>
          {product.inStock === false ? (
            "OUT OF STOCK"
          ) : compact ? (
            <ShoppingBag size={15} />
          ) : (
            <>
              QUICK ADD <Plus size={13} />
            </>
          )}
        </button>
      </div>
      <div className="product-info">
        <span className="product-brand">{product.brand}</span>
        <button className="product-name" onClick={onOpen}>
          {product.name}
        </button>
        <div className="product-price">
          <b>{money(product.price)}</b>
          {discount > 0 && (
            <>
              <del>{money(product.mrp)}</del>
              <span>({discount}% off)</span>
            </>
          )}
          {product.rating > 0 && (
            <span className="product-rating">
              <Star size={12} fill="currentColor" /> {product.rating}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

function ProductModal({
  product,
  onClose,
  onSelect,
  onAdd,
  wishedIds,
  onWish,
}: {
  product: Product;
  onClose: () => void;
  onSelect: (product: Product) => void;
  onAdd: (product: Product, quantity: number) => void;
  wishedIds: string[];
  onWish: (id: string) => void;
}) {
  const [active, setActive] = useState(product);
  const [image, setImage] = useState(0);
  const [size, setSize] = useState(product.sizes[0] ?? "");
  const [color, setColor] = useState(product.colors[0]?.name ?? "");
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState<Record<string, unknown>[]>([]);
  const [related, setRelated] = useState<Product[]>([]);
  useEffect(() => {
    setActive(product);
    setImage(0);
    setSize(product.sizes[0] ?? "");
    setColor(product.colors[0]?.name ?? "");
    setQuantity(1);
    let alive = true;
    services.products
      .reviews<unknown>(product.slug)
      .then((result) => {
        const data = (result as { data?: unknown[] }).data ?? [];
        if (alive)
          setReviews(
            data.filter((x): x is Record<string, unknown> => Boolean(x) && typeof x === "object"),
          );
      })
      .catch(() => {
        if (alive) setReviews([]);
      });
    services.products
      .recommendations<unknown>(product.slug, 4)
      .then((result) => {
        const data = (result as { data?: unknown[] }).data ?? [];
        if (alive) setRelated(data.map(mapProduct).filter((x): x is Product => x !== null));
      })
      .catch(() => {
        if (alive) setRelated([]);
      });
    return () => {
      alive = false;
    };
  }, [product.id, product.slug]);
  const sizes = [
    ...new Set([...(product.sizes ?? []), ...(product.variants ?? []).flatMap((v) => v.sizes)]),
  ];
  const colors = [
    ...new Map(
      [...(product.colors ?? []), ...(product.variants ?? []).flatMap((v) => v.colors)].map((c) => [
        c.name,
        c,
      ]),
    ).values(),
  ];
  const choose = (nextSize: string, nextColor: string) => {
    setSize(nextSize);
    setColor(nextColor);
    const variant = product.variants?.find(
      (v) =>
        (!nextSize || v.sizes.includes(nextSize)) &&
        (!nextColor || v.colors.some((c) => c.name === nextColor)),
    );
    if (variant) {
      setActive(variant);
      setImage(0);
      setQuantity(1);
    } else setActive(product);
  };
  const maxQuantity = active.stock ?? 99;
  const wished = wishedIds.includes(active.id);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section className="product-modal" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close icon-button" onClick={onClose}>
          <X />
        </button>
        <div className="modal-gallery">
          {active.images[image] && <img src={active.images[image]} alt={active.name} />}
          <div className="gallery-thumbs">
            {active.images.map((src, i) => (
              <button
                className={image === i ? "selected" : ""}
                key={src + i}
                onClick={() => setImage(i)}
              >
                <img src={src} alt="" />
              </button>
            ))}
          </div>
        </div>
        <div className="modal-details">
          <span className="eyebrow">
            {active.brand} · {active.category}
          </span>
          <h2>{active.name}</h2>
          {active.rating > 0 && (
            <div className="modal-rating">
              <span className="stars">{"★".repeat(Math.round(active.rating))}</span> {active.rating}{" "}
              <span>({active.reviewCount} reviews)</span>
            </div>
          )}
          <div className="modal-price">
            <b>{money(active.price)}</b>
            {active.mrp > active.price && (
              <>
                <del>{money(active.mrp)}</del>
                <span>{Math.round((1 - active.price / active.mrp) * 100)}% off</span>
              </>
            )}
          </div>
          <p>{active.description}</p>
          <div className="modal-specs">
            {active.highlights.slice(0, 3).map((h) => (
              <span key={h}>
                <Check size={14} />
                {h}
              </span>
            ))}
          </div>
          {colors.length > 0 && (
            <>
              <div className="size-label">
                <b>Colour · {color}</b>
              </div>
              <div className="color-options">
                {colors.map((c) => (
                  <button
                    key={c.name}
                    className={color === c.name ? "chosen" : ""}
                    title={c.name}
                    onClick={() => choose(size, c.name)}
                  >
                    <i style={c.hex ? { background: c.hex } : undefined} />
                  </button>
                ))}
              </div>
            </>
          )}
          {sizes.length > 0 && (
            <>
              <div className="size-label">
                <b>Select size</b>
                <a href="#footer">Size guide</a>
              </div>
              <div className="size-options">
                {sizes.map((s) => (
                  <button
                    className={size === s ? "chosen" : ""}
                    key={s}
                    onClick={() => choose(s, color)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="size-label">
            <b>
              {active.inStock === false
                ? "Out of stock"
                : active.stock == null
                  ? "Availability"
                  : "Quantity"}
            </b>
            {active.stock != null && <span>{active.stock} available</span>}
          </div>
          {active.stock != null && (
            <div className="qty-control modal-qty">
              <button onClick={() => setQuantity(Math.max(1, quantity - 1))}>
                <Minus size={12} />
              </button>
              {quantity}
              <button onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}>
                <Plus size={12} />
              </button>
            </div>
          )}
          <div className="modal-actions">
            <button
              className="button button-dark"
              disabled={active.inStock === false}
              onClick={() =>
                active.sizes.length === 0 || size
                  ? onAdd(active, quantity)
                  : alert("Please select a size")
              }
            >
              {active.inStock === false
                ? "Out of stock"
                : `Add to bag · ${money(active.price * quantity)}`}
            </button>
            <button
              className={wished ? "icon-button wished" : "icon-button"}
              onClick={() => onWish(active.id)}
            >
              <Heart size={20} fill={wished ? "currentColor" : "none"} />
            </button>
          </div>
          {reviews.length > 0 && (
            <section>
              <h3>Reviews</h3>
              {reviews.slice(0, 3).map((review, i) => (
                <p key={String(review["id"] ?? i)}>
                  {String(review["title"] ?? review["comment"] ?? "")} ·{" "}
                  {String(review["rating"] ?? "")}/5
                </p>
              ))}
            </section>
          )}
          {related.length > 0 && (
            <section>
              <h3>You may also like</h3>
              <div className="product-grid">
                {related.map((item) => (
                  <ProductCard
                    key={item.id}
                    product={item}
                    wished={false}
                    onWish={() => undefined}
                    onOpen={() => onSelect(item)}
                    onAdd={() => onAdd(item, 1)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </section>
    </div>
  );
}

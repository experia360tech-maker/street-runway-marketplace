/** API v1 client. Set VITE_API_URL to the deployment origin, without /api/v1. */
const configuredOrigin = (import.meta.env["VITE_API_URL"] as string | undefined)?.replace(
  /\/$/,
  "",
);
const usesLocalDevProxy =
  import.meta.env.DEV &&
  typeof window !== "undefined" &&
  (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
const baseUrl = usesLocalDevProxy
  ? "/api/v1"
  : configuredOrigin
    ? `${new URL(configuredOrigin).origin}/api/v1`
    : undefined;
const PANEL_KEY = "modora-api-panel";
export type Panel = "website" | "vendor" | "admin";

export function getApiToken() {
  return typeof window === "undefined"
    ? null
    : window.localStorage.getItem(`modora-api-token-${getApiPanel()}`);
}
export function getApiPanel(): Panel {
  if (typeof window === "undefined") return "website";
  const panel = window.localStorage.getItem(PANEL_KEY);
  return panel === "admin" || panel === "vendor" ? panel : "website";
}
export function setApiToken(token: string, panel: Panel = "website") {
  window.localStorage.setItem(`modora-api-token-${panel}`, token);
  window.localStorage.setItem(PANEL_KEY, panel);
}
export function clearApiToken() {
  if (typeof window === "undefined") return;
  for (const panel of ["website", "vendor", "admin"])
    window.localStorage.removeItem(`modora-api-token-${panel}`);
  window.localStorage.removeItem(PANEL_KEY);
}
export function isApiConfigured() {
  return Boolean(baseUrl);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public payload?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (!baseUrl) throw new Error("VITE_API_URL is not configured.");
  const headers = new Headers(options.headers);
  headers.set("Accept", "application/json");
  const token = getApiToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData) && typeof options.body === "string")
    headers.set("Content-Type", "application/json");
  const timeout = new AbortController();
  const timeoutId = options.signal ? undefined : setTimeout(() => timeout.abort(), 20000);
  let response: Response;
  try {
    const requestUrl = /^https?:\/\//i.test(path) ? path : `${baseUrl}/${path.replace(/^\//, "")}`;
    const origin = configuredOrigin ? new URL(configuredOrigin).origin : "";
    if (origin.endsWith(".ngrok-free.dev")) headers.set("ngrok-skip-browser-warning", "true");
    response = await fetch(requestUrl, {
      ...options,
      headers,
      signal: options.signal ?? timeout.signal,
      credentials: "omit",
    });
  } catch (error) {
    if (timeout.signal.aborted) throw new Error("The API did not respond within 20 seconds.");
    if (error instanceof TypeError)
      throw new Error("Could not reach the marketplace API. Check the API URL and CORS settings.");
    throw error;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") ?? "";
  const payload: unknown = contentType.includes("json")
    ? await response.json()
    : contentType.startsWith("text/html")
      ? await response.text()
      : await response.text();
  if (!response.ok) {
    const body =
      typeof payload === "object" && payload !== null
        ? (payload as Record<string, unknown>)
        : undefined;
    const messageKey = ["message", "error", "detail"].find(
      (key) => typeof body?.[key] === "string",
    );
    const description = messageKey && body
      ? String(body[messageKey])
      : `API request failed (${response.status})`;
    if (response.status === 401) clearApiToken();
    throw new ApiError(description, response.status, payload);
  }
  return payload as T;
}

const q = (params?: Record<string, string | number | boolean | undefined | null>) => {
  if (!params) return "";
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `?${text}` : "";
};
const id = (value: string | number) => encodeURIComponent(String(value));
const get = <T>(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
) => apiRequest<T>(`${path}${q(params)}`);
const post = <T>(path: string, body?: unknown) =>
  apiRequest<T>(path, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const put = <T>(path: string, body: unknown) =>
  apiRequest<T>(path, { method: "PUT", body: JSON.stringify(body) });
const patch = <T>(path: string, body: unknown = {}) =>
  apiRequest<T>(path, { method: "PATCH", body: JSON.stringify(body) });
const del = <T>(path: string) => apiRequest<T>(path, { method: "DELETE" });
const upload = <T>(path: string, body: FormData, method: "POST" | "PUT" = "POST") =>
  apiRequest<T>(path, { method, body });
const invoice = (path: string) => apiRequest<string>(path, { headers: { Accept: "text/html" } });

export const services = {
  health: () => get("health"),
  auth: {
    login: <T>(credentials: unknown) => post<T>("auth/login", credentials),
    register: <T>(details: unknown) => post<T>("auth/register", details),
    vendorRegister: <T>(details: unknown) => post<T>("auth/vendor/register", details),
    me: <T>() => get<T>("auth/me"),
    logout: () => post("auth/logout"),
    resendVerification: <T>(body: unknown) => post<T>("auth/email/resend", body),
    verifyEmail: <T>(signedUrl: string) => apiRequest<T>(signedUrl),
    forgotPassword: <T>(email: string) => post<T>("auth/forgot-password", { email }),
    resetPassword: <T>(body: unknown) => post<T>("auth/reset-password", body),
  },
  profile: {
    update: <T>(body: unknown) => put<T>("profile", body),
    changePassword: <T>(body: unknown) => put<T>("profile/password", body),
  },
  categories: {
    list: <T>(params?: Record<string, string | number>) => get<T>("categories", params),
    show: <T>(slug: string) => get<T>(`categories/${id(slug)}`),
  },
  products: {
    list: <T>(params?: Record<string, string | number | undefined>) => get<T>("products", params),
    show: <T>(slug: string) => get<T>(`products/${id(slug)}`),
    reviews: <T>(slug: string, params?: Record<string, string | number>) =>
      get<T>(`products/${id(slug)}/reviews`, params),
    recommendations: <T>(slug: string, limit = 8) =>
      get<T>(`products/${id(slug)}/recommendations`, { limit }),
    latest: <T>(params?: Record<string, string | number>) => get<T>("latest-arrivals", params),
  },
  cart: {
    get: <T>() => get<T>("cart"),
    add: <T>(productId: string | number, quantity: number) =>
      post<T>("cart/items", { product_id: productId, quantity }),
    update: <T>(itemId: string | number, quantity: number) =>
      put<T>(`cart/items/${id(itemId)}`, { quantity }),
    remove: <T>(itemId: string | number) => del<T>(`cart/items/${id(itemId)}`),
    clear: <T>() => del<T>("cart"),
    merge: <T>(items: unknown[]) => post<T>("cart/merge", { items }),
  },
  addresses: {
    list: <T>() => get<T>("addresses"),
    show: <T>(addressId: string | number) => get<T>(`addresses/${id(addressId)}`),
    create: <T>(body: unknown) => post<T>("addresses", body),
    update: <T>(addressId: string | number, body: unknown) =>
      put<T>(`addresses/${id(addressId)}`, body),
    patch: <T>(addressId: string | number, body: unknown) =>
      patch<T>(`addresses/${id(addressId)}`, body),
    remove: <T>(addressId: string | number) => del<T>(`addresses/${id(addressId)}`),
    setDefault: <T>(addressId: string | number) => patch<T>(`addresses/${id(addressId)}/default`),
  },
  checkout: {
    preview: <T>(addressId?: string | number, couponCode?: string) =>
      get<T>("checkout", { address_id: addressId, coupon_code: couponCode }),
  },
  orders: {
    list: <T>(params?: Record<string, string | number>) => get<T>("orders", params),
    show: <T>(orderId: string | number) => get<T>(`orders/${id(orderId)}`),
    create: <T>(body: unknown) => post<T>("orders", body),
    cancel: <T>(orderId: string | number, reason: string) =>
      post<T>(`orders/${id(orderId)}/cancel`, { reason }),
    invoice: (orderId: string | number) => invoice(`orders/${id(orderId)}/invoice`),
  },
  wishlist: {
    list: <T>() => get<T>("wishlist"),
    ids: <T>() => get<T>("wishlist/ids"),
    add: <T>(productId: string | number) => post<T>("wishlist", { product_id: productId }),
    remove: <T>(productId: string | number) => del<T>(`wishlist/${id(productId)}`),
    moveToCart: <T>(productId: string | number) =>
      post<T>(`wishlist/${id(productId)}/move-to-cart`),
  },
  recentlyViewed: {
    list: <T>(limit = 20) => get<T>("recently-viewed", { limit }),
    add: <T>(productId: string | number) => post<T>("recently-viewed", { product_id: productId }),
    remove: <T>(productId: string | number) => del<T>(`recently-viewed/${id(productId)}`),
    clear: <T>() => del<T>("recently-viewed"),
  },
  recommendations: { personalized: <T>(limit = 8) => get<T>("recommendations", { limit }) },
  reviews: {
    eligible: <T>() => get<T>("reviews/eligible"),
    mine: <T>() => get<T>("reviews/mine"),
    create: <T>(body: unknown) => post<T>("reviews", body),
    update: <T>(reviewId: string | number, body: unknown) =>
      put<T>(`reviews/${id(reviewId)}`, body),
    remove: <T>(reviewId: string | number) => del<T>(`reviews/${id(reviewId)}`),
  },
  returns: {
    list: <T>() => get<T>("returns"),
    create: <T>(body: unknown) => post<T>("returns", body),
  },
  vendor: {
    dashboard: <T>(params?: Record<string, string>) => get<T>("vendor/dashboard", params),
    products: {
      list: <T>(params?: Record<string, string | number>) => get<T>("vendor/products", params),
      create: <T>(body: unknown) => post<T>("vendor/products", body),
      show: <T>(productId: string | number) => get<T>(`vendor/products/${id(productId)}`),
      update: <T>(productId: string | number, body: unknown) =>
        put<T>(`vendor/products/${id(productId)}`, body),
      patch: <T>(productId: string | number, body: unknown) =>
        patch<T>(`vendor/products/${id(productId)}`, body),
      remove: <T>(productId: string | number) => del<T>(`vendor/products/${id(productId)}`),
      uploadImages: <T>(productId: string | number, files: FormData) =>
        upload<T>(`vendor/products/${id(productId)}/images`, files),
      removeImage: <T>(productId: string | number, imageId: string | number) =>
        del<T>(`vendor/products/${id(productId)}/images/${id(imageId)}`),
      primaryImage: <T>(productId: string | number, imageId: string | number) =>
        patch<T>(`vendor/products/${id(productId)}/images/${id(imageId)}/primary`),
    },
    orders: {
      list: <T>(params?: Record<string, string>) => get<T>("vendor/orders", params),
      counts: <T>() => get<T>("vendor/orders/counts"),
      show: <T>(orderId: string | number) => get<T>(`vendor/orders/${id(orderId)}`),
      updateStatus: <T>(orderId: string | number, body: unknown) =>
        patch<T>(`vendor/orders/${id(orderId)}/status`, body),
    },
    reviews: {
      list: <T>(params?: Record<string, string | number>) => get<T>("vendor/reviews", params),
      reply: <T>(reviewId: string | number, reply: string) =>
        put<T>(`vendor/reviews/${id(reviewId)}/reply`, { reply }),
      removeReply: <T>(reviewId: string | number) => del<T>(`vendor/reviews/${id(reviewId)}/reply`),
    },
  },
  admin: {
    dashboard: <T>(params?: Record<string, string | number>) => get<T>("admin/dashboard", params),
    categories: {
      list: <T>(params?: Record<string, string | number | boolean>) =>
        get<T>("admin/categories", params),
      show: <T>(categoryId: string | number) => get<T>(`admin/categories/${id(categoryId)}`),
      create: <T>(body: unknown) => post<T>("admin/categories", body),
      update: <T>(categoryId: string | number, body: unknown) =>
        put<T>(`admin/categories/${id(categoryId)}`, body),
      patch: <T>(categoryId: string | number, body: unknown) =>
        patch<T>(`admin/categories/${id(categoryId)}`, body),
      remove: <T>(categoryId: string | number) => del<T>(`admin/categories/${id(categoryId)}`),
    },
    coupons: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/coupons", params),
      show: <T>(couponId: string | number) => get<T>(`admin/coupons/${id(couponId)}`),
      create: <T>(body: unknown) => post<T>("admin/coupons", body),
      update: <T>(couponId: string | number, body: unknown) =>
        put<T>(`admin/coupons/${id(couponId)}`, body),
      patch: <T>(couponId: string | number, body: unknown) =>
        patch<T>(`admin/coupons/${id(couponId)}`, body),
      remove: <T>(couponId: string | number) => del<T>(`admin/coupons/${id(couponId)}`),
    },
    customers: {
      list: <T>(params?: Record<string, string | number | boolean>) =>
        get<T>("admin/customers", params),
      show: <T>(customerId: string | number) => get<T>(`admin/customers/${id(customerId)}`),
      update: <T>(customerId: string | number, body: unknown) =>
        put<T>(`admin/customers/${id(customerId)}`, body),
      patch: <T>(customerId: string | number, body: unknown) =>
        patch<T>(`admin/customers/${id(customerId)}`, body),
      setStatus: <T>(customerId: string | number, isActive: boolean) =>
        patch<T>(`admin/customers/${id(customerId)}/status`, { is_active: isActive }),
      remove: <T>(customerId: string | number) => del<T>(`admin/customers/${id(customerId)}`),
    },
    orders: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/orders", params),
      show: <T>(orderId: string | number) => get<T>(`admin/orders/${id(orderId)}`),
      update: <T>(orderId: string | number, body: unknown) =>
        put<T>(`admin/orders/${id(orderId)}`, body),
      patch: <T>(orderId: string | number, body: unknown) =>
        patch<T>(`admin/orders/${id(orderId)}`, body),
      remove: <T>(orderId: string | number) => del<T>(`admin/orders/${id(orderId)}`),
      invoice: (orderId: string | number) => invoice(`admin/orders/${id(orderId)}/invoice`),
      payment: <T>(orderId: string | number, paymentStatus: string) =>
        patch<T>(`admin/orders/${id(orderId)}/payment`, { payment_status: paymentStatus }),
      vendorOrderStatus: <T>(
        orderId: string | number,
        vendorOrderId: string | number,
        body: unknown,
      ) => patch<T>(`admin/orders/${id(orderId)}/vendor-orders/${id(vendorOrderId)}/status`, body),
    },
    products: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/products", params),
      show: <T>(productId: string | number) => get<T>(`admin/products/${id(productId)}`),
      update: <T>(productId: string | number, body: unknown) =>
        put<T>(`admin/products/${id(productId)}`, body),
      patch: <T>(productId: string | number, body: unknown) =>
        patch<T>(`admin/products/${id(productId)}`, body),
      remove: <T>(productId: string | number) => del<T>(`admin/products/${id(productId)}`),
      approve: <T>(productId: string | number) =>
        patch<T>(`admin/products/${id(productId)}/approve`),
      reject: <T>(productId: string | number, reason: string) =>
        patch<T>(`admin/products/${id(productId)}/reject`, { reason }),
    },
    reports: {
      coupons: <T>(params?: Record<string, string | number>) =>
        get<T>("admin/reports/coupons", params),
      customers: <T>(params?: Record<string, string | number>) =>
        get<T>("admin/reports/customers", params),
      inventory: <T>(params?: Record<string, string | number>) =>
        get<T>("admin/reports/inventory", params),
      products: <T>(params?: Record<string, string | number>) =>
        get<T>("admin/reports/products", params),
      sales: <T>(params?: Record<string, string | number>) => get<T>("admin/reports/sales", params),
      vendors: <T>(params?: Record<string, string | number>) =>
        get<T>("admin/reports/vendors", params),
    },
    returns: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/returns", params),
      update: <T>(returnId: string | number, body: unknown) =>
        patch<T>(`admin/returns/${id(returnId)}`, body),
    },
    reviews: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/reviews", params),
      remove: <T>(reviewId: string | number) => del<T>(`admin/reviews/${id(reviewId)}`),
      status: <T>(reviewId: string | number, status: string) =>
        patch<T>(`admin/reviews/${id(reviewId)}/status`, { status }),
    },
    vendors: {
      list: <T>(params?: Record<string, string | number>) => get<T>("admin/vendors", params),
      show: <T>(vendorId: string | number) => get<T>(`admin/vendors/${id(vendorId)}`),
      update: <T>(vendorId: string | number, body: unknown) =>
        put<T>(`admin/vendors/${id(vendorId)}`, body),
      patch: <T>(vendorId: string | number, body: unknown) =>
        patch<T>(`admin/vendors/${id(vendorId)}`, body),
      remove: <T>(vendorId: string | number) => del<T>(`admin/vendors/${id(vendorId)}`),
      approve: <T>(vendorId: string | number) => patch<T>(`admin/vendors/${id(vendorId)}/approve`),
      reject: <T>(vendorId: string | number, reason: string) =>
        patch<T>(`admin/vendors/${id(vendorId)}/reject`, { reason }),
    },
    latestArrivals: {
      get: <T>() => get<T>("admin/settings/latest-arrivals"),
      update: <T>(durationDays: number) =>
        put<T>("admin/settings/latest-arrivals", { duration_days: durationDays }),
    },
  },
};

import { useState, type FormEvent, type ReactNode } from "react";
import { ApiError, services } from "@/lib/api";

type Module =
  | "Vendors"
  | "Products"
  | "Categories"
  | "Customers"
  | "Orders"
  | "Coupons"
  | "Returns"
  | "Reviews"
  | "Reports"
  | "Latest arrivals";
const errText = (e: unknown) => (e instanceof Error ? e.message : "API request failed.");
function ActionForm({
  title,
  children,
  onSubmit,
}: {
  title: string;
  children: ReactNode;
  onSubmit: (data: FormData) => Promise<unknown>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      await onSubmit(new FormData(form));
      setMessage("Saved to the marketplace API.");
      form.reset();
    } catch (e) {
      setError(
        e instanceof ApiError
          ? (Object.values(
              (e.payload as { errors?: Record<string, string[]> } | undefined)?.errors ?? {},
            ).flat()[0] ?? e.message)
          : errText(e),
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <form className="portal-form portal-action-form" onSubmit={submit}>
      <h3>{title}</h3>
      {children}
      <button className="portal-primary" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
      {message && <p role="status">{message}</p>}
      {error && (
        <p role="alert" className="portal-error">
          {error}
        </p>
      )}
    </form>
  );
}
function Input({
  label,
  name,
  type = "text",
  required = true,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <input name={name} type={type} required={required} />
    </label>
  );
}
function Select({
  label,
  name,
  values,
  required = true,
}: {
  label: string;
  name: string;
  values: string[];
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <select name={name} required={required}>
        {values.map((v) => (
          <option key={v} value={v}>
            {v.replaceAll("_", " ")}
          </option>
        ))}
      </select>
    </label>
  );
}
function Textarea({
  label,
  name,
  required = true,
}: {
  label: string;
  name: string;
  required?: boolean;
}) {
  return (
    <label>
      {label}
      <textarea name={name} required={required} rows={3} />
    </label>
  );
}

export function AdminActions({ module }: { module: Module }) {
  if (module === "Vendors")
    return (
      <>
        <ActionForm
          title="Approve vendor application"
          onSubmit={(d) => services.admin.vendors.approve(String(d.get("vendor_id")))}
        >
          <Input label="Vendor profile ID" name="vendor_id" type="number" />
        </ActionForm>
        <ActionForm
          title="Reject vendor application"
          onSubmit={(d) =>
            services.admin.vendors.reject(String(d.get("vendor_id")), String(d.get("reason")))
          }
        >
          <Input label="Vendor profile ID" name="vendor_id" type="number" />
          <Textarea label="Required rejection reason" name="reason" />
        </ActionForm>
      </>
    );
  if (module === "Products")
    return (
      <>
        <ActionForm
          title="Approve product listing"
          onSubmit={(d) => services.admin.products.approve(String(d.get("product_id")))}
        >
          <Input label="Product ID" name="product_id" type="number" />
        </ActionForm>
        <ActionForm
          title="Reject product listing"
          onSubmit={(d) =>
            services.admin.products.reject(String(d.get("product_id")), String(d.get("reason")))
          }
        >
          <Input label="Product ID" name="product_id" type="number" />
          <Textarea label="Required rejection reason" name="reason" />
        </ActionForm>
        <ActionForm
          title="Update authorized catalog fields"
          onSubmit={(d) =>
            services.admin.products.patch(String(d.get("product_id")), {
              price: Number(d.get("price")),
              stock: Number(d.get("stock")),
              is_active: d.get("is_active") === "true",
            })
          }
        >
          <Input label="Product ID" name="product_id" type="number" />
          <Input label="Price" name="price" type="number" />
          <Input label="Stock" name="stock" type="number" />
          <Select label="Active" name="is_active" values={["true", "false"]} />
        </ActionForm>
      </>
    );
  if (module === "Categories")
    return (
      <>
        <ActionForm
          title="Create category or subcategory"
          onSubmit={(d) =>
            services.admin.categories.create({
              name: String(d.get("name")),
              parent_id: d.get("parent_id") ? Number(d.get("parent_id")) : null,
              description: String(d.get("description") || ""),
              is_active: d.get("is_active") === "true",
            })
          }
        >
          <Input label="Name" name="name" />
          <Input
            label="Parent category ID (blank for top level)"
            name="parent_id"
            type="number"
            required={false}
          />
          <Textarea label="Description" name="description" required={false} />
          <Select label="Active" name="is_active" values={["true", "false"]} />
        </ActionForm>
        <ActionForm
          title="Update or remove category"
          onSubmit={async (d) => {
            const id = String(d.get("category_id"));
            const method = String(d.get("action"));
            if (method === "delete") return services.admin.categories.remove(id);
            return services.admin.categories.patch(id, {
              name: String(d.get("name")),
              parent_id: d.get("parent_id") ? Number(d.get("parent_id")) : null,
              is_active: d.get("is_active") === "true",
            });
          }}
        >
          <Input label="Category ID" name="category_id" type="number" />
          <Select label="Action" name="action" values={["update", "delete"]} />
          <Input label="Name (for update)" name="name" required={false} />
          <Input
            label="Parent ID (blank for root)"
            name="parent_id"
            type="number"
            required={false}
          />
          <Select label="Active (for update)" name="is_active" values={["true", "false"]} />
        </ActionForm>
      </>
    );
  if (module === "Customers")
    return (
      <ActionForm
        title="Enable or disable a customer account"
        onSubmit={(d) =>
          services.admin.customers.setStatus(
            String(d.get("customer_id")),
            d.get("is_active") === "true",
          )
        }
      >
        <Input label="Customer ID" name="customer_id" type="number" />
        <Select label="Account active" name="is_active" values={["true", "false"]} />
      </ActionForm>
    );
  if (module === "Orders")
    return (
      <>
        <ActionForm
          title="Update payment status"
          onSubmit={(d) =>
            services.admin.orders.payment(
              String(d.get("order_id")),
              String(d.get("payment_status")),
            )
          }
        >
          <Input label="Order ID" name="order_id" type="number" />
          <Select
            label="Payment status"
            name="payment_status"
            values={["pending", "paid", "failed", "refunded"]}
          />
        </ActionForm>
        <ActionForm
          title="Update vendor fulfillment"
          onSubmit={(d) =>
            services.admin.orders.vendorOrderStatus(
              String(d.get("order_id")),
              String(d.get("vendor_order_id")),
              {
                status: String(d.get("status")),
                tracking_number: String(d.get("tracking_number") || ""),
                carrier: String(d.get("carrier") || ""),
                reason: String(d.get("reason") || ""),
              },
            )
          }
        >
          <Input label="Order ID" name="order_id" type="number" />
          <Input label="Vendor order ID" name="vendor_order_id" type="number" />
          <Select
            label="Status"
            name="status"
            values={["confirmed", "shipped", "delivered", "cancelled"]}
          />
          <Input label="Carrier" name="carrier" required={false} />
          <Input label="Tracking number" name="tracking_number" required={false} />
          <Input label="Reason (required when cancelling)" name="reason" required={false} />
        </ActionForm>
        <ActionForm
          title="Open authenticated invoice"
          onSubmit={async (d) => {
            const html = await services.admin.orders.invoice(String(d.get("order_id")));
            const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
            window.open(url, "_blank", "noopener");
            window.setTimeout(() => URL.revokeObjectURL(url), 60000);
          }}
        >
          <Input label="Order ID" name="order_id" type="number" />
        </ActionForm>
      </>
    );
  if (module === "Coupons")
    return (
      <>
        <ActionForm
          title="Create coupon"
          onSubmit={(d) =>
            services.admin.coupons.create({
              code: String(d.get("code")).trim().toUpperCase(),
              description: String(d.get("description") || ""),
              type: String(d.get("type")),
              value: Number(d.get("value")),
              min_order_amount: Number(d.get("min_order_amount") || 0),
              max_discount: d.get("max_discount") ? Number(d.get("max_discount")) : null,
              usage_limit: d.get("usage_limit") ? Number(d.get("usage_limit")) : null,
              usage_limit_per_user: d.get("usage_limit_per_user")
                ? Number(d.get("usage_limit_per_user"))
                : null,
              starts_at: d.get("starts_at") || null,
              expires_at: d.get("expires_at") || null,
              is_active: d.get("is_active") === "true",
            })
          }
        >
          <Input label="Code" name="code" />
          <Select label="Discount type" name="type" values={["percent", "fixed"]} />
          <Input label="Value" name="value" type="number" />
          <Input label="Minimum order amount" name="min_order_amount" type="number" />
          <Input label="Maximum discount" name="max_discount" type="number" required={false} />
          <Input label="Total usage limit" name="usage_limit" type="number" required={false} />
          <Input
            label="Per customer usage limit"
            name="usage_limit_per_user"
            type="number"
            required={false}
          />
          <Input label="Starts at" name="starts_at" type="datetime-local" required={false} />
          <Input label="Expires at" name="expires_at" type="datetime-local" required={false} />
          <Select label="Active" name="is_active" values={["true", "false"]} />
        </ActionForm>
        <ActionForm
          title="Update or delete coupon"
          onSubmit={(d) => {
            const couponId = String(d.get("coupon_id"));
            if (String(d.get("action")) === "delete") {
              return window.confirm("Delete this coupon?")
                ? services.admin.coupons.remove(couponId)
                : Promise.reject(new Error("Coupon deletion cancelled."));
            }
            return services.admin.coupons.patch(couponId, {
              code: String(d.get("code")).trim().toUpperCase(),
              description: String(d.get("description") || ""),
              type: String(d.get("type")),
              value: Number(d.get("value")),
              min_order_amount: Number(d.get("min_order_amount") || 0),
              max_discount: d.get("max_discount") ? Number(d.get("max_discount")) : null,
              usage_limit: d.get("usage_limit") ? Number(d.get("usage_limit")) : null,
              usage_limit_per_user: d.get("usage_limit_per_user")
                ? Number(d.get("usage_limit_per_user"))
                : null,
              starts_at: d.get("starts_at") || null,
              expires_at: d.get("expires_at") || null,
              is_active: d.get("is_active") === "true",
            });
          }}
        >
          <Input label="Coupon ID" name="coupon_id" type="number" />
          <Select label="Action" name="action" values={["update", "delete"]} />
          <Input label="Code (for update)" name="code" required={false} />
          <Select label="Discount type" name="type" values={["percent", "fixed"]} />
          <Input label="Value" name="value" type="number" required={false} />
          <Input
            label="Minimum order amount"
            name="min_order_amount"
            type="number"
            required={false}
          />
          <Input label="Maximum discount" name="max_discount" type="number" required={false} />
          <Input label="Total usage limit" name="usage_limit" type="number" required={false} />
          <Input
            label="Per customer usage limit"
            name="usage_limit_per_user"
            type="number"
            required={false}
          />
          <Input label="Starts at" name="starts_at" type="datetime-local" required={false} />
          <Input label="Expires at" name="expires_at" type="datetime-local" required={false} />
          <Select label="Active (for update)" name="is_active" values={["true", "false"]} />
        </ActionForm>
      </>
    );
  if (module === "Returns")
    return (
      <ActionForm
        title="Update return request"
        onSubmit={(d) =>
          services.admin.returns.update(String(d.get("return_id")), {
            status: String(d.get("status")),
            reference: String(d.get("reference") || ""),
            restock: d.get("restock") === "true",
          })
        }
      >
        <Input label="Return ID" name="return_id" type="number" />
        <Select label="Status" name="status" values={["approved", "rejected", "refunded"]} />
        <Textarea label="Rejection reason or receipt reference" name="reference" required={false} />
        <Select label="Restock returned item" name="restock" values={["false", "true"]} />
      </ActionForm>
    );
  if (module === "Reviews")
    return (
      <>
        <ActionForm
          title="Moderate customer review"
          onSubmit={(d) =>
            services.admin.reviews.status(String(d.get("review_id")), String(d.get("status")))
          }
        >
          <Input label="Review ID" name="review_id" type="number" />
          <Select label="Status" name="status" values={["approved", "hidden", "rejected"]} />
        </ActionForm>
        <ActionForm
          title="Remove customer review"
          onSubmit={(d) => {
            if (!window.confirm("Permanently remove this review?"))
              return Promise.reject(new Error("Review removal cancelled."));
            return services.admin.reviews.remove(String(d.get("review_id")));
          }}
        >
          <Input label="Review ID" name="review_id" type="number" />
        </ActionForm>
      </>
    );
  if (module === "Reports")
    return (
      <ActionForm
        title="Export report CSV"
        onSubmit={async (d) => {
          const report = String(d.get("report"));
          const params: Record<string, string | number> = { format: "csv" };
          if (report === "inventory" && d.get("threshold"))
            params["threshold"] = Number(d.get("threshold"));
          if (report === "products" && d.get("sort")) params["sort"] = String(d.get("sort"));
          if (report === "sales") params["group_by"] = String(d.get("group_by"));
          const result =
            await services.admin.reports[
              report as "sales" | "vendors" | "products" | "customers" | "inventory" | "coupons"
            ](params);
          const blob = new Blob([typeof result === "string" ? result : JSON.stringify(result)], {
            type: "text/csv",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `modora-${report}-report.csv`;
          a.click();
          URL.revokeObjectURL(url);
        }}
      >
        <Select
          label="Report"
          name="report"
          values={["sales", "vendors", "products", "customers", "inventory", "coupons"]}
        />
        <Select label="Sales grouping" name="group_by" values={["day", "week", "month"]} />
        <Input label="Inventory threshold" name="threshold" type="number" required={false} />
        <Input label="Sort field" name="sort" required={false} />
      </ActionForm>
    );
  return (
    <ActionForm
      title="Latest arrivals window"
      onSubmit={(d) => services.admin.latestArrivals.update(Number(d.get("duration_days")))}
    >
      <Input label="Duration in days (1–365)" name="duration_days" type="number" />
    </ActionForm>
  );
}

export function VendorActions({ module }: { module: "Products" | "Orders" | "Reviews" }) {
  if (module === "Products")
    return (
      <>
        <ActionForm
          title="Create product option"
          onSubmit={(d) =>
            services.vendor.products.create({
              category_id: Number(d.get("category_id")),
              name: String(d.get("name")),
              sku: String(d.get("sku")),
              description: String(d.get("description") || ""),
              price: Number(d.get("price")),
              compare_at_price: d.get("compare_at_price")
                ? Number(d.get("compare_at_price"))
                : null,
              stock: Number(d.get("stock")),
              variant_group: String(d.get("variant_group") || ""),
              variant_size: String(d.get("variant_size") || ""),
              variant_color: String(d.get("variant_color") || ""),
              is_active: d.get("is_active") === "true",
            })
          }
        >
          <Input label="Category ID" name="category_id" type="number" />
          <Input label="Product name" name="name" />
          <Input label="Unique SKU" name="sku" />
          <Textarea label="Description" name="description" required={false} />
          <Input label="Price" name="price" type="number" />
          <Input label="Compare-at price" name="compare_at_price" type="number" required={false} />
          <Input label="Stock" name="stock" type="number" />
          <Input label="Variant group" name="variant_group" required={false} />
          <Input label="Size" name="variant_size" required={false} />
          <Input label="Color" name="variant_color" required={false} />
          <Select label="Active" name="is_active" values={["true", "false"]} />
        </ActionForm>
        <ActionForm
          title="Update or delete product"
          onSubmit={(d) =>
            String(d.get("action")) === "delete"
              ? window.confirm("Delete this product listing?")
                ? services.vendor.products.remove(String(d.get("product_id")))
                : Promise.reject(new Error("Product deletion cancelled."))
              : services.vendor.products.patch(String(d.get("product_id")), {
                  price: Number(d.get("price")),
                  stock: Number(d.get("stock")),
                  is_active: d.get("is_active") === "true",
                })
          }
        >
          <Input label="Product ID" name="product_id" type="number" />
          <Select label="Action" name="action" values={["update", "delete"]} />
          <Input label="Price (for update)" name="price" type="number" required={false} />
          <Input label="Stock (for update)" name="stock" type="number" required={false} />
          <Select label="Active (for update)" name="is_active" values={["true", "false"]} />
        </ActionForm>
        <ActionForm
          title="Set primary product image"
          onSubmit={(d) =>
            services.vendor.products.primaryImage(
              String(d.get("product_id")),
              String(d.get("image_id")),
            )
          }
        >
          <Input label="Product ID" name="product_id" type="number" />
          <Input label="Image ID" name="image_id" type="number" />
        </ActionForm>
        <ActionForm
          title="Delete product image"
          onSubmit={(d) =>
            window.confirm("Delete this product image?")
              ? services.vendor.products.removeImage(
                  String(d.get("product_id")),
                  String(d.get("image_id")),
                )
              : Promise.reject(new Error("Image deletion cancelled."))
          }
        >
          <Input label="Product ID" name="product_id" type="number" />
          <Input label="Image ID" name="image_id" type="number" />
        </ActionForm>
      </>
    );
  if (module === "Orders")
    return (
      <ActionForm
        title="Update assigned order fulfillment"
        onSubmit={(d) =>
          services.vendor.orders.updateStatus(String(d.get("vendor_order_id")), {
            status: String(d.get("status")),
            carrier: String(d.get("carrier") || ""),
            tracking_number: String(d.get("tracking_number") || ""),
            reason: String(d.get("reason") || ""),
          })
        }
      >
        <Input label="Vendor order ID" name="vendor_order_id" type="number" />
        <Select
          label="Status"
          name="status"
          values={["confirmed", "shipped", "delivered", "cancelled"]}
        />
        <Input label="Carrier" name="carrier" required={false} />
        <Input label="Tracking number" name="tracking_number" required={false} />
        <Textarea label="Reason (for cancellation)" name="reason" required={false} />
      </ActionForm>
    );
  return (
    <>
      <ActionForm
        title="Reply to a customer review"
        onSubmit={(d) =>
          services.vendor.reviews.reply(String(d.get("review_id")), String(d.get("reply")))
        }
      >
        <Input label="Review ID" name="review_id" type="number" />
        <Textarea label="Reply" name="reply" />
      </ActionForm>
      <ActionForm
        title="Remove your reply"
        onSubmit={(d) => services.vendor.reviews.removeReply(String(d.get("review_id")))}
      >
        <Input label="Review ID" name="review_id" type="number" />
      </ActionForm>
    </>
  );
}

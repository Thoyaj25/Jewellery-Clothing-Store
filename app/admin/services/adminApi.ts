import type { Product } from "@/src/types/product";

export type AuditEntry = {
  id: number;
  admin?: string | null;
  action: string;
  product_id?: number | null;
  payload?: unknown;
  ip?: string | null;
  created_at: string;
};

export type Enquiry = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  status: string;
  created_at: string;
};

export async function fetchProducts(): Promise<Product[]> {
  const res = await fetch("/api/admin/products");
  if (!res.ok) throw new Error("Failed to fetch products");
  return res.json();
}

export async function deleteProduct(id: number | string) {
  const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete product");
}

export async function toggleProductVisibility(id: number | string, isVisible: boolean) {
  const res = await fetch(`/api/products/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ isVisible }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to update product visibility");
  }

  return res.json();
}

// 🧱 STEP 17.3 — Add the frontend service for bulk delete
export async function deleteProducts(ids: (number | string)[]) {
  const res = await fetch("/api/products/bulk-delete", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ ids }),
  });

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to delete products");
  }

  return res.json();
}

export async function fetchAudits(params: {
  page: number;
  limit: number;
  admin?: string;
  action?: string;
}) {
  const q = new URLSearchParams();

  q.set("page", String(params.page));
  q.set("limit", String(params.limit));

  if (params.admin) q.set("admin", params.admin);
  if (params.action) q.set("action", params.action);

  const res = await fetch(`/api/admin/audit?${q.toString()}`);
  if (!res.ok) throw new Error("Failed to fetch audits");

  return res.json();
}

export async function fetchEnquiries(params?: {
  page?: number;
  limit?: number;
  search?: string;
  status?: "new" | "contacted" | "completed" | "";
}) {
  const q = new URLSearchParams();

  q.set("page", String(params?.page ?? 1));
  q.set("limit", String(params?.limit ?? 20));

  if (params?.search?.trim()) {
    q.set("search", params.search.trim());
  }

  if (params?.status) {
    q.set("status", params.status);
  }

  const res = await fetch(`/api/admin/enquiries?${q.toString()}`);

  if (!res.ok) {
    throw new Error("Failed to fetch enquiries");
  }

  return res.json();
}

export async function updateEnquiryStatus(
  id: number,
  status: "new" | "contacted" | "completed"
) {
  const res = await fetch("/api/admin/enquiries", {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id,
      status,
    }),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data.error || "Failed to update enquiry status"
    );
  }

  return data;
}

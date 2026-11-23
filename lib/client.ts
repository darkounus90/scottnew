export interface Category {
  id: string;
  name: string;
  description: string;
  status: "active" | "archived";
  createdAt: string;
  updatedAt: string;
}
export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  categoryId: string;
  images: string[];
  status: "draft" | "published" | "archived";
  createdAt: string;
  updatedAt: string;
}
export interface Admin {
  id: string;
  name: string;
  email: string;
  role: "customer" | "superadmin" | "viewer";
  status: "active" | "disabled";
}
export async function api<T>(
  url: string,
  method = "GET",
  data?: unknown,
): Promise<T> {
  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: data ? { "Content-Type": "application/json" } : undefined,
    body: data ? JSON.stringify(data) : undefined,
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "No se pudo completar la solicitud.");
  return result as T;
}
export const getAllProducts = () => api<Product[]>("/api/catalog/products");
export const getAllCategories = () =>
  api<Category[]>("/api/catalog/categories");

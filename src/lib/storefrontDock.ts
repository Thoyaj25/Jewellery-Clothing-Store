export function getStorefrontDockMode(pathname: string): "browse" | "inline" | "hidden" {
  const route = pathname.replace(/\/+$/, "") || "/";
  if (route === "/admin" || route.startsWith("/admin/") || route === "/cart" || route === "/checkout" || route.startsWith("/product/")) return "hidden";
  if (route === "/" || route === "/products" || route === "/jewellery") return "browse";
  return "inline";
}

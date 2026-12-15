import type { Product } from "@/src/domain/product";

export const finderCategories = ["Any category", "Jewellery", "Handbags", "Clothing"] as const;
export const finderOccasions = ["Any occasion", "Wedding", "Festive", "Everyday"] as const;

type FinderFilters = {
  category: (typeof finderCategories)[number];
  occasion: (typeof finderOccasions)[number];
  maxPrice: number | null;
};

const categoryWords = {
  Jewellery: /jewell?ery|necklace|haram|bangle|bracelet|earring|kada|bridal sets/i,
  Handbags: /handbag|clutch|purse/i,
  Clothing: /cloth|saree|kurti|kids wear|lehenga|lehanga|dress|fashion wear/i,
};

const occasionWords = {
  Wedding: /\b(weddings?|bridal|brides?|ceremon(?:y|ies))\b/i,
  Festive: /\b(festive|festivals?|celebrations?|diwali|traditional)\b/i,
  Everyday: /\b(everyday|casual|daily|dailywear|office)\b/i,
};

export function parseFinderFilters(params: URLSearchParams): FinderFilters | null {
  const category = finderCategories.find((value) => value === (params.get("category") ?? "Any category"));
  const occasion = finderOccasions.find((value) => value === (params.get("occasion") ?? "Any occasion"));
  const budget = params.get("budget") ?? "";
  if (!category || !occasion || (budget && !/^[1-9]\d{0,5}$/.test(budget))) return null;
  return { category, occasion, maxPrice: budget ? Number(budget) : null };
}

export function findShoppingProducts(products: readonly Product[], filters: FinderFilters) {
  return products
    .filter((p) => {
      const category = p.category ?? "";
      const text = `${p.name} ${category} ${p.description ?? ""}`;
      return (
        Number.isSafeInteger(p.id) &&
        p.id > 0 &&
        Boolean(p.name.trim()) &&
        p.isVisible !== false &&
        typeof p.stockQuantity === "number" &&
        Number.isFinite(p.stockQuantity) &&
        p.stockQuantity > 0 &&
        Number.isFinite(p.price) &&
        p.price > 0 &&
        !/not for sale|development-only product|synthetic product exclusively for|API Test Clutch|DEALER AVAILABILITY TEST/i.test(text) &&
        !/^(xxxxxx|testing)$/i.test(p.name.trim()) &&
        category.trim().toLowerCase() !== "testing" &&
        (filters.maxPrice === null || p.price <= filters.maxPrice) &&
        (filters.category === "Any category" || categoryWords[filters.category].test(category)) &&
        (filters.occasion === "Any occasion" || occasionWords[filters.occasion].test(text))
      );
    })
    .sort((a, b) => a.price - b.price || a.id - b.id)
    .slice(0, 3)
    .map(({ id, name, price }) => ({ id, name, price }));
}

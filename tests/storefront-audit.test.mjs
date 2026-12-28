import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import ts from "typescript";
function load(path, deps = {}) {
  const { outputText } = ts.transpileModule(readFileSync(new URL(`../${path}`, import.meta.url), "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const mod = { exports: {} };
  new Function("module", "exports", "require", outputText)(mod, mod.exports, (name) => { if (!(name in deps)) throw Error(name); return deps[name]; });
  return mod.exports;
}
const categories = load("src/lib/productCategories.ts");
const jewellery = load("src/lib/jewelleryCollections.ts");
const { getStorefrontCategory } = load("src/lib/storefrontCategory.ts", {"@/src/lib/productCategories": categories, "@/src/lib/jewelleryCollections": jewellery});
const saree = {id:30, name:"Mal Mal Cotton saree with stitched blouse", category:"Kurtis", description:"Cotton saree", price:1250, image:"/example.jpg"};
test("corrects the reviewed legacy saree without classifying jewellery by styling copy", () => {
  assert.equal(getStorefrontCategory(saree), "Sarees");
  assert.equal(getStorefrontCategory({...saree, name:"New kurti"}), "Kurtis");
  assert.equal(getStorefrontCategory({...saree, category:"Kids Wear"}), "Kids Wear");
  assert.equal(getStorefrontCategory({...saree, id:87, name:"Royal Antique Gold Coin Haram Necklace Set", category:"Imitation Jewellery → Necklace Sets", description:"Wear with a saree"}), "Long Harams");
});
test("formatted Indian currency keeps fractional prices and spacing consistent", () => {
  const {formatINR} = load("src/lib/formatINR.ts");
  assert.equal(formatINR(3999), "₹3,999");
  assert.equal(formatINR(1250.5), "₹1,250.50");
});
test("corrected product copy is scoped to matching legacy content", async () => {
  const item = {id:28, name:"Mayuri Salwar Suit Set", category:"Kurtis", description:"Premium cotton kurti.", stockQuantity:null, price:1650, image:"/example.jpg"};
  const edited = {...item, description:"Owner-approved updated description."};
  const copy = load("src/lib/getProducts.ts", {"@/src/services/productService": {getVisibleProducts: async () => [item, edited]}, "@/src/lib/legacyBlobAssets": load("src/lib/legacyBlobAssets.ts")});
  const [one, two] = await copy.getProducts();
  assert.match(one.description, /salwar suit set/i);
  assert.equal(one.price, item.price);
  assert.equal(one.stockQuantity, item.stockQuantity);
  assert.deepEqual(two, edited);
  assert.equal(copy.isGeneratedProductCopy(one), true);
});

test("persistent dock is restricted to storefront browsing routes", () => {
  const {getStorefrontDockMode} = load("src/lib/storefrontDock.ts");
  for (const path of ["/", "/products", "/products/", "/jewellery"]) assert.equal(getStorefrontDockMode(path), "browse", path);
  for (const path of ["/product/94", "/product/34/", "/cart", "/cart/", "/checkout", "/admin", "/admin/orders"]) assert.equal(getStorefrontDockMode(path), "hidden", path);
  for (const path of ["/contact", "/track-order", "/faq", "/wishlist"]) assert.equal(getStorefrontDockMode(path), "inline", path);
});

test("storefront promotional shipping claims are removed without hiding actual charges", () => {
  for (const path of ["app/components/Hero.tsx", "app/components/WhyChooseUs.tsx", "app/product/[id]/page.tsx", "app/components/CartSummary.tsx"]) {
    const source = readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
    assert.doesNotMatch(source, /free[ -]shipping|₹100.{0,60}₹2,000/i, path);
  }
  const cart = readFileSync(new URL("../app/components/CartSummary.tsx", import.meta.url), "utf8");
  assert.match(cart, /const total = subtotal \+ shippingCost/);
  assert.match(cart, /<span>Shipping<\/span>/);
  const policy = readFileSync(new URL("../app/shipping-policy/page.tsx", import.meta.url), "utf8");
  assert.match(policy, /Orders below ₹2,000 have a shipping charge of ₹100/);
});

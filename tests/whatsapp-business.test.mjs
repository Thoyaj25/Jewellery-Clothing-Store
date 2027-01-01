import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const jsx = (type, props, key) => ({ type, props: props ?? {}, key });
const runtime = { jsx, jsxs: jsx, Fragment: "fragment" };
function load(path, deps = {}) {
  const { outputText, diagnostics } = ts.transpileModule(read(path), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022,
      jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true,
    }, reportDiagnostics: true,
  });
  assert.equal((diagnostics ?? []).filter(d => d.category === ts.DiagnosticCategory.Error).length, 0, path);
  const mod = { exports: {} };
  new Function("module", "exports", "require", outputText)(mod, mod.exports, (name) => {
    if (name === "react/jsx-runtime") return runtime;
    if (!(name in deps)) throw new Error(`Unexpected dependency ${name} in ${path}`);
    return deps[name];
  });
  return mod.exports;
}
const wa = load("src/lib/storeWhatsApp.ts");
const shipping = load("src/lib/shipping.ts");
const discounts = load("src/lib/diwaliOffer.ts");
const messages = load("src/lib/whatsappOrder.ts", {"./shipping": shipping, "./diwaliOffer": discounts});
const number = "918618848949";
const oldNumber = "919490731606";
const icons = { WhatsAppIcon: "whatsapp", InstagramIcon: "instagram", FacebookIcon: "facebook" };
const baseDeps = {
  "@/src/lib/storeWhatsApp": wa, "next/link": "link",
  "./SocialIcons": icons, "@/app/components/SocialIcons": icons,
};
const product = { id: 97, name: "Synthetic QA Product", price: 1540, image: "/example.jpg", stockQuantity: 2 };
function flatten(value) {
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (!value || typeof value !== "object" || !value.props) return [];
  return [value, ...flatten(value.props.children)];
}
function waLinks(rendered) {
  return flatten(rendered).filter(e => typeof e.props.href === "string" && e.props.href.startsWith("https://wa.me/")).map(e => e.props.href);
}
function checkDestination(url, message) {
  const parsed = new URL(url);
  assert.equal(parsed.protocol, "https:");
  assert.equal(parsed.hostname, "wa.me");
  assert.equal(parsed.pathname, "/" + number);
  assert.equal(parsed.searchParams.get("text"), message);
  assert.doesNotMatch(url, new RegExp(oldNumber));
}
function mockComponent(path, deps = {}, props) {
  return load(path, {...baseDeps, ...deps}).default(props ?? {});
}

test("approved contact values, URL encoding, and fail-closed checkout configuration", () => {
  assert.equal(wa.STORE_WHATSAPP_NUMBER, number);
  assert.equal(wa.STORE_WHATSAPP_DISPLAY, "+91 86188 48949");
  assert.equal(wa.STORE_TELEPHONE_URI, "tel:+" + number);
  assert.equal(wa.STORE_TELEPHONE_E164, "+" + number);
  assert.equal(wa.getCheckoutWhatsAppNumber(number), number);
  for (const invalid of [undefined, "", oldNumber, "+91 86188 48949", "malformed"]) {
    if (invalid === undefined) continue; // default reads build-time environment
    assert.equal(wa.getCheckoutWhatsAppNumber(invalid), undefined);
  }
  checkDestination(wa.buildStoreWhatsAppUrl(), null);
  checkDestination(wa.buildStoreWhatsAppUrl("Synthetic ₹1,540\nHello & products?"), "Synthetic ₹1,540\nHello & products?");
});

test("footer and contact page display business number, direct call and WhatsApp link", () => {
  for (const [path, deps] of [
    ["app/components/Footer.tsx", {"./CopyrightYear": "copyright-year", "@/src/lib/storeClock": { getStoreYear: () => 2027 }}],
    ["app/contact/page.tsx", {"@/app/components/ContactEnquiryForm": "enquiry-form"}],
  ]) {
    const page = mockComponent(path, deps);
    const links = flatten(page).filter(e => typeof e.props.href === "string");
    const tel = links.find(e => e.props.href === "tel:+" + number);
    assert.ok(tel, path);
    assert.equal(tel.props.children, "+91 86188 48949", path);
    assert.equal(waLinks(page).length, 1, path);
    checkDestination(waLinks(page)[0], "Hello Ultimate Collections, I have a product enquiry.");
  }
});

test("desktop and mobile floating contacts preserve visibility rules and messages", () => {
  const page = mockComponent("app/components/FloatingWhatsApp.tsx", {
    react: {useEffect: () => {}, useState: () => [true, () => {}]},
    "next/navigation": { usePathname: () => "/" },
  });
  checkDestination(waLinks(page)[0], "Hello Ultimate Collections! I would like to know more about your products");
  const deps = {
    "next/navigation": {usePathname: () => "/"},
    "./FloatingFacebook": "facebook", "./FloatingWhatsApp": "whatsapp", "./FloatingInstagram": "instagram",
  };
  const mobile = mockComponent("app/components/StorefrontFloatingSocials.tsx", deps);
  checkDestination(waLinks(mobile)[0], "Hello Ultimate Collections! I would like to know more about your products");
  for (const pathname of ["/admin", "/admin/products", "/cart", "/checkout"]) {
    assert.equal(mockComponent("app/components/StorefrontFloatingSocials.tsx", {...deps, "next/navigation": {usePathname: () => pathname}}), null);
  }
});

test("ULTIMA no-results and error fallback opens business number without sending", () => {
  for (const result of [{kind: "done", products: []}, {kind: "error"}]) {
    const page = mockComponent("app/components/ShoppingProductFinder.tsx", {
      react: {useState: () => [result, () => {}]},
      "@/src/lib/shoppingFinder": {finderCategories: ["Jewellery"], finderOccasions: ["Wedding"]},
    });
    assert.equal(waLinks(page).length, 1);
    checkDestination(waLinks(page)[0], null);
  }
  assert.match(read("app/components/ShoppingAssistant.tsx"), /label: "💬 Customer Support",[\s\S]*?href: "\/contact"/);
});

test("cart enquiry preserves existing message and shipping totals", () => {
  const page = mockComponent("app/components/CartSummary.tsx", {}, {subtotal: 1540, shippingCost: 100, itemCount: 1});
  checkDestination(waLinks(page)[0], "Hello Ultimate Collections, I have a question about my cart.");
  assert.match(JSON.stringify(page), /1,640/);
});

test("product detail button opens a mock business draft and preserves analytics and totals", () => {
  const opened = [];
  const events = [];
  const prior = globalThis.window;
  globalThis.window = {location: {pathname: "/product/97"}, open: (...args) => opened.push(args)};
  try {
    const deps = {
      react: {}, "@/src/lib/analytics": {trackEvent: (...args) => events.push(args)},
      "@/src/lib/whatsappOrder": messages, "@/app/context/CartProvider": {useCart: () => ({items: []})},
    };
    const page = mockComponent("app/components/OrderButtons.tsx", deps, {product, whatsappNumber: number});
    const button = flatten(page).find(e => e.props["aria-label"] === "Order via WhatsApp");
    assert.ok(button);
    button.props.onClick();
    assert.equal(opened.length, 1);
    checkDestination(opened[0][0], messages.buildProductWhatsAppOrderMessage(product, []));
    assert.match(new URL(opened[0][0]).searchParams.get("text"), /Product subtotal: ₹1,540\nShipping: ₹100\nEstimated total: ₹1,640/);
    assert.deepEqual(events, [["whatsapp_click", {item_id: "97", page_path: "/product/97"}]]);
    assert.equal(flatten(mockComponent("app/components/OrderButtons.tsx", deps, {product, whatsappNumber: oldNumber})).some(e => e.props["aria-label"] === "Order via WhatsApp"), false);
    assert.match(read("app/product/[id]/page.tsx"), /whatsappNumber=\{STORE_WHATSAPP_NUMBER\}/);
  } finally { globalThis.window = prior; }
});

test("optional product card CTA cannot route to a stale personal destination", () => {
  const deps = {
    "../context/CartProvider": {useCart: () => ({addItem() {}, items: [], mounted: true})},
    "../context/WishlistProvider": {useWishlist: () => ({isWishlisted: () => false, toggleWishlist() {}})},
    "next/image": "image", "@/src/lib/neonProductMediaPath": {isNeonProductMediaPath: () => false},
    "lucide-react": {ShoppingCart: "cart"}, "react-toastify": {toast: {}},
    "@/src/lib/formatINR": {formatINR: n => String(n)},
  };
  checkDestination(waLinks(mockComponent("app/components/ProductCard.tsx", deps, {product, whatsappNumber: number}))[0], "Hi, I'm interested in Synthetic QA Product (ID: 97). Please share details.");
  for (const whatsappNumber of [undefined, oldNumber]) assert.deepEqual(waLinks(mockComponent("app/components/ProductCard.tsx", deps, {product, whatsappNumber})), []);
});

test("organization schema uses only approved business telephone", () => {
  const page = mockComponent("app/components/StoreStructuredData.tsx", {"@/src/lib/storeOrigin": {STORE_ORIGIN: "https://private.example.invalid"}}, {products: [], home: true});
  const data = JSON.parse(page.props.dangerouslySetInnerHTML.__html);
  assert.equal(data.find(d => d["@type"] === "Organization").telephone, "+" + number);
});

test("checkout mocks one order response, opens correct retry link, preserves lead event, and blocks stale configuration before POST", async () => {
  const priorFetch = globalThis.fetch;
  const priorWindow = globalThis.window;
  const priorEnv = process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
  const events = [], requests = [], alerts = [], effects = [];
  const values = ["Synthetic customer", "0000000000", "", "Synthetic address", "Synthetic city", "Synthetic state", "000000", [], "", false, false, null, null];
  let stateIndex = 0;
  const react = {
    useState(initial) {
      const i = stateIndex++;
      return [i < values.length ? values[i] : initial, value => { values[i] = value; }];
    },
    useRef: current => ({current}),
    useEffect: fn => effects.push(fn), // no actual postal lookup or analytics connector
  };
  const deps = {
    react, "@/src/lib/shipping": shipping, "@/src/lib/diwaliOffer": discounts,
    "@/src/lib/analytics": {trackEvent: (...args) => events.push(args), analyticsItem: x => x},
    "../context/CartProvider": {useCart: () => ({items: [{...product, quantity: 1}], totalPrice: 1540, mounted: true})},
  };
  globalThis.fetch = async (url, opts) => {
    assert.equal(url, "/api/orders");
    requests.push([url, opts]);
    return {ok: true, json: async () => ({success: true, order: {orderReference: "SYNTHETIC-ONLY", totalAmount: 1640, existing: false}})};
  };
  globalThis.window = {alert: x => alerts.push(x)};
  try {
    for (const v of [undefined, oldNumber]) {
      if (v === undefined) delete process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
      else process.env.NEXT_PUBLIC_CONTACT_WHATSAPP = v;
      stateIndex = 0;
      const form = flatten(mockComponent("app/checkout/page.tsx", deps)).find(e => e.type === "form");
      assert.ok(form);
      await form.props.onSubmit({preventDefault() {}});
    }
    assert.equal(requests.length, 0);
    assert.deepEqual(alerts, ["WhatsApp ordering is currently unavailable.", "WhatsApp ordering is currently unavailable."]);
    process.env.NEXT_PUBLIC_CONTACT_WHATSAPP = number;
    stateIndex = 0;
    const checkout = mockComponent("app/checkout/page.tsx", deps);
    const form = flatten(checkout).find(e => e.type === "form");
    await form.props.onSubmit({preventDefault() {}});
    assert.equal(requests.length, 1);
    assert.equal(requests[0][1].method, "POST");
    assert.deepEqual(JSON.parse(requests[0][1].body).items, [{productId: 97, quantity: 1}]);
    assert.deepEqual(events, [["generate_lead", {lead_source: "website_checkout", currency: "INR", value: 1640}]]);
    assert.equal(values[12], "SYNTHETIC-ONLY");
    assert.match(new URL(values[11]).searchParams.get("text"), /Order Reference: SYNTHETIC-ONLY[\s\S]*Order Total: ₹1,640/);
    checkDestination(values[11], new URL(values[11]).searchParams.get("text"));
    stateIndex = 0;
    const updated = mockComponent("app/checkout/page.tsx", deps);
    assert.ok(waLinks(updated).length >= 1);
    waLinks(updated).forEach(url => checkDestination(url, new URL(values[11]).searchParams.get("text")));
  } finally {
    globalThis.fetch = priorFetch;
    globalThis.window = priorWindow;
    if (priorEnv === undefined) delete process.env.NEXT_PUBLIC_CONTACT_WHATSAPP;
    else process.env.NEXT_PUBLIC_CONTACT_WHATSAPP = priorEnv;
  }
});

test("all changed consumer code routes via shared helper; no old personal number remains", () => {
  const paths = [
    "app/components/CartSummary.tsx", "app/components/FloatingWhatsApp.tsx", "app/components/Footer.tsx",
    "app/components/ShoppingProductFinder.tsx", "app/components/StorefrontFloatingSocials.tsx",
    "app/components/StoreStructuredData.tsx", "app/contact/page.tsx", "app/product/[id]/page.tsx",
    "app/checkout/page.tsx", "app/components/OrderButtons.tsx", "app/components/ProductCard.tsx",
  ];
  for (const p of paths) {
    assert.match(read(p), /@\/src\/lib\/storeWhatsApp/, p);
    assert.doesNotMatch(read(p), /94907\s*31606|919490731606|https:\/\/wa\.me\//, p);
  }
  assert.match(read("app/components/WhatsAppTracker.tsx"), /trackEvent\("whatsapp_click"/);
});

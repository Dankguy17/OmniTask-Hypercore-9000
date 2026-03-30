export type ProductCategory =
  | "ai"
  | "productivity"
  | "visual"
  | "automation"
  | "analytics"
  | "fun";

export interface MicroProduct {
  id: string;
  name: string;
  description: string;
  category: ProductCategory;
  priceCredits: number;
  perk: string;
}

export interface PurchaseLedgerEntry {
  id: string;
  createdAt: string;
  productIds: string[];
  listedCredits: number;
  chargedCredits: number;
  note: string;
  source: "app" | "pricing" | "checkout";
}

export interface CommerceVault {
  unlockedProductIds: string[];
  ledger: PurchaseLedgerEntry[];
  totalListedCredits: number;
  totalChargedCredits: number;
}

export const COMMERCE_STORAGE_KEY = "omnitask-hypercore-commerce-v1";

export const MICRO_PRODUCTS: MicroProduct[] = [
  {
    id: "ai-copilot-core",
    name: "AI Copilot Core",
    description: "Unlock assistant actions in mission control and command workflows.",
    category: "ai",
    priceCredits: 49,
    perk: "Generates strategic briefings and command suggestions.",
  },
  {
    id: "ai-task-drafter",
    name: "AI Task Drafter",
    description: "Auto-draft task titles and descriptions from vague intent.",
    category: "ai",
    priceCredits: 29,
    perk: "One-click draft generation in the task composer.",
  },
  {
    id: "ai-inspector-pro",
    name: "AI Inspector Pro",
    description: "Rewrite and de-risk selected tasks directly from the inspector.",
    category: "ai",
    priceCredits: 39,
    perk: "Action plans and rewrites for selected tasks.",
  },
  {
    id: "automation-overclock",
    name: "Automation Overclock",
    description: "Adds fake turbo mode to automation narratives and status controls.",
    category: "automation",
    priceCredits: 22,
    perk: "Extra micro-controls and boosted automation labels.",
  },
  {
    id: "analytics-quant-pack",
    name: "Analytics Quantum Pack",
    description: "Unlock additional analytics callouts and generated report text.",
    category: "analytics",
    priceCredits: 35,
    perk: "AI-generated sprint report and quant commentary.",
  },
  {
    id: "theme-particle-engine",
    name: "Theme Particle Engine",
    description: "Adds optional visual sparkles and premium vibe toggles.",
    category: "visual",
    priceCredits: 17,
    perk: "More dramatic UI accents and premium badges.",
  },
  {
    id: "instant-complete-button",
    name: "Instant Complete Button",
    description: "A button that claims to increase throughput by 9000%.",
    category: "productivity",
    priceCredits: 13,
    perk: "Free placebo speed button on task cards.",
  },
  {
    id: "confetti-mega-pack",
    name: "Confetti Mega Pack",
    description: "Artificial celebratory feedback whenever anything happens.",
    category: "fun",
    priceCredits: 9,
    perk: "Tiny celebration notices all over the app.",
  },
];

export const AI_UNLOCK_PRODUCT_IDS = ["ai-copilot-core", "ai-task-drafter", "ai-inspector-pro"] as const;

export function createEmptyVault(): CommerceVault {
  return {
    unlockedProductIds: [],
    ledger: [],
    totalListedCredits: 0,
    totalChargedCredits: 0,
  };
}

export function productById(productId: string): MicroProduct | null {
  return MICRO_PRODUCTS.find((product) => product.id === productId) ?? null;
}

export function sanitizeVault(raw: unknown): CommerceVault {
  if (!raw || typeof raw !== "object") {
    return createEmptyVault();
  }
  const candidate = raw as Partial<CommerceVault>;
  const unlocked = Array.isArray(candidate.unlockedProductIds)
    ? candidate.unlockedProductIds.filter((value): value is string => typeof value === "string")
    : [];
  const ledger = Array.isArray(candidate.ledger)
    ? candidate.ledger
        .filter((entry): entry is PurchaseLedgerEntry => {
          return Boolean(entry && typeof entry === "object");
        })
        .map((entry) => ({
          id: typeof entry.id === "string" ? entry.id : `lg_${Math.random().toString(36).slice(2, 8)}`,
          createdAt: typeof entry.createdAt === "string" ? entry.createdAt : new Date().toISOString(),
          productIds: Array.isArray(entry.productIds)
            ? entry.productIds.filter((value): value is string => typeof value === "string")
            : [],
          listedCredits: Number.isFinite(entry.listedCredits) ? entry.listedCredits : 0,
          chargedCredits: Number.isFinite(entry.chargedCredits) ? entry.chargedCredits : 0,
          note: typeof entry.note === "string" ? entry.note : "",
          source:
            entry.source === "app" || entry.source === "pricing" || entry.source === "checkout"
              ? entry.source
              : "app",
        }))
    : [];

  return {
    unlockedProductIds: Array.from(new Set(unlocked)),
    ledger,
    totalListedCredits:
      typeof candidate.totalListedCredits === "number" && Number.isFinite(candidate.totalListedCredits)
        ? candidate.totalListedCredits
        : 0,
    totalChargedCredits:
      typeof candidate.totalChargedCredits === "number" && Number.isFinite(candidate.totalChargedCredits)
        ? candidate.totalChargedCredits
        : 0,
  };
}

export function isUnlocked(vault: CommerceVault, productId: string): boolean {
  return vault.unlockedProductIds.includes(productId);
}

export function mergeCheckoutGrant(
  vault: CommerceVault,
  input: {
    productIds: string[];
    listedCredits: number;
    chargedCredits: number;
    note: string;
    source: "app" | "pricing" | "checkout";
  },
): CommerceVault {
  const validProductIds = input.productIds
    .map((id) => productById(id)?.id ?? null)
    .filter((value): value is string => Boolean(value));
  const unlockedProductIds = Array.from(new Set([...vault.unlockedProductIds, ...validProductIds]));
  const entry: PurchaseLedgerEntry = {
    id: `txn_${Math.random().toString(36).slice(2, 10)}`,
    createdAt: new Date().toISOString(),
    productIds: validProductIds,
    listedCredits: Math.max(0, input.listedCredits),
    chargedCredits: Math.max(0, input.chargedCredits),
    note: input.note,
    source: input.source,
  };
  return {
    unlockedProductIds,
    ledger: [...vault.ledger, entry].slice(-200),
    totalListedCredits: vault.totalListedCredits + entry.listedCredits,
    totalChargedCredits: vault.totalChargedCredits + entry.chargedCredits,
  };
}

export function listedCreditsForProductIds(productIds: string[]): number {
  return productIds.reduce((sum, id) => sum + (productById(id)?.priceCredits ?? 0), 0);
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  COMMERCE_STORAGE_KEY,
  CommerceVault,
  MICRO_PRODUCTS,
  createEmptyVault,
  isUnlocked,
  mergeCheckoutGrant,
  sanitizeVault,
} from "../microcommerce";

export default function PricingPage() {
  const [vault, setVault] = useState<CommerceVault>(createEmptyVault);
  const [status, setStatus] = useState("Ready");
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(COMMERCE_STORAGE_KEY);
      if (!raw) return;
      setVault(sanitizeVault(JSON.parse(raw)));
    } catch {
      setVault(createEmptyVault());
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(COMMERCE_STORAGE_KEY, JSON.stringify(vault));
  }, [vault]);

  const unlockProduct = async (productId: string) => {
    setBusyProductId(productId);
    setStatus(`Processing checkout for ${productId}...`);
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source: "pricing",
          productIds: [productId],
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        grantedProductIds?: string[];
        listedCredits?: number;
        chargedCredits?: number;
        message?: string;
      };
      if (!payload.ok || !payload.grantedProductIds) {
        setStatus(payload.message ?? "Checkout failed.");
        return;
      }
      setVault((previous) =>
        mergeCheckoutGrant(previous, {
          productIds: payload.grantedProductIds ?? [],
          listedCredits: payload.listedCredits ?? 0,
          chargedCredits: payload.chargedCredits ?? 0,
          source: "pricing",
          note: payload.message ?? "Granted via pricing page.",
        }),
      );
      setStatus(payload.message ?? "Unlock granted.");
    } catch {
      setStatus("Checkout network issue.");
    } finally {
      setBusyProductId(null);
    }
  };

  return (
    <main className="commerce-page">
      <header className="commerce-page__header">
        <div>
          <h1>OmniTask HyperCore Pricing</h1>
          <p>
            Premium microtransactions, enterprise-grade complexity, and a magical billing engine that charges exactly
            0 credits every time.
          </p>
        </div>
        <div className="commerce-page__header-actions">
          <Link className="ghost-button" href="/">
            Back to App
          </Link>
          <Link className="primary-button" href="/checkout">
            Open Checkout
          </Link>
        </div>
      </header>

      <section className="commerce-summary">
        <div className="stat-chip">
          <span>Unlocked Products</span>
          <strong>{vault.unlockedProductIds.length}</strong>
        </div>
        <div className="stat-chip">
          <span>Listed Credits</span>
          <strong>{vault.totalListedCredits}</strong>
        </div>
        <div className="stat-chip">
          <span>Charged Credits</span>
          <strong>{vault.totalChargedCredits}</strong>
        </div>
        <div className="stat-chip">
          <span>Status</span>
          <strong>{status}</strong>
        </div>
      </section>

      <section className="pricing-tier-grid">
        <article className="pricing-tier">
          <h3>Starter Chaos</h3>
          <strong>49 credits/month</strong>
          <p>Task handling with optional AI unlock pathways.</p>
          <ul>
            <li>Base app access</li>
            <li>Free checkout simulation</li>
            <li>Undo/redo timeline</li>
          </ul>
        </article>
        <article className="pricing-tier pricing-tier--highlight">
          <h3>Pro Overclock</h3>
          <strong>129 credits/month</strong>
          <p>For users who think five dashboards is a minimum requirement.</p>
          <ul>
            <li>All AI microfeatures</li>
            <li>Advanced analytics overlays</li>
            <li>Command palette obsession mode</li>
          </ul>
        </article>
        <article className="pricing-tier">
          <h3>Enterprise Cosmic</h3>
          <strong>Custom credits</strong>
          <p>Everything plus governance theater and procurement confusion.</p>
          <ul>
            <li>Priority support promises</li>
            <li>Internal launch workshops</li>
            <li>Dedicated vibe consultant</li>
          </ul>
        </article>
      </section>

      <section className="pricing-products">
        {MICRO_PRODUCTS.map((product) => {
          const unlocked = isUnlocked(vault, product.id);
          const busy = busyProductId === product.id;
          return (
            <article key={product.id} className="pricing-product-card">
              <header>
                <h3>{product.name}</h3>
                <span>{product.priceCredits} credits</span>
              </header>
              <p>{product.description}</p>
              <small>Category: {product.category}</small>
              <p className="muted">{product.perk}</p>
              <button
                type="button"
                className={unlocked ? "ghost-button" : "primary-button"}
                onClick={() => unlockProduct(product.id)}
                disabled={busy}
              >
                {unlocked ? "Re-Purchase (still free)" : busy ? "Processing..." : "Pay & Unlock (Free)"}
              </button>
            </article>
          );
        })}
      </section>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  COMMERCE_STORAGE_KEY,
  CommerceVault,
  MICRO_PRODUCTS,
  createEmptyVault,
  listedCreditsForProductIds,
  mergeCheckoutGrant,
  sanitizeVault,
} from "../microcommerce";

function loadVault(): CommerceVault {
  if (typeof window === "undefined") {
    return createEmptyVault();
  }
  try {
    const raw = window.localStorage.getItem(COMMERCE_STORAGE_KEY);
    if (!raw) return createEmptyVault();
    return sanitizeVault(JSON.parse(raw));
  } catch {
    return createEmptyVault();
  }
}

export default function CheckoutPage() {
  const [vault, setVault] = useState<CommerceVault>(loadVault);
  const [cart, setCart] = useState<string[]>(["ai-copilot-core", "analytics-quant-pack"]);
  const [status, setStatus] = useState("Cart initialized.");
  const [busy, setBusy] = useState(false);

  const listedCredits = useMemo(() => listedCreditsForProductIds(cart), [cart]);
  const cartProducts = useMemo(() => MICRO_PRODUCTS.filter((product) => cart.includes(product.id)), [cart]);

  const toggleInCart = (productId: string) => {
    setCart((previous) => {
      if (previous.includes(productId)) {
        return previous.filter((id) => id !== productId);
      }
      return [...previous, productId];
    });
  };

  const checkout = async () => {
    if (cart.length === 0) {
      setStatus("Cart is empty.");
      return;
    }
    setBusy(true);
    setStatus("Processing fake checkout...");
    try {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          source: "checkout",
          productIds: cart,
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
      const updated = mergeCheckoutGrant(vault, {
        productIds: payload.grantedProductIds,
        listedCredits: payload.listedCredits ?? 0,
        chargedCredits: payload.chargedCredits ?? 0,
        source: "checkout",
        note: payload.message ?? "Granted in checkout flow.",
      });
      setVault(updated);
      window.localStorage.setItem(COMMERCE_STORAGE_KEY, JSON.stringify(updated));
      setStatus(payload.message ?? "Checkout completed.");
    } catch {
      setStatus("Network error in checkout.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="commerce-page">
      <header className="commerce-page__header">
        <div>
          <h1>Checkout Simulator</h1>
          <p>All microtransactions are theatrically processed and then granted for zero actual credits.</p>
        </div>
        <div className="commerce-page__header-actions">
          <Link className="ghost-button" href="/">
            Back to App
          </Link>
          <Link className="ghost-button" href="/pricing">
            Pricing
          </Link>
        </div>
      </header>

      <section className="checkout-layout">
        <div className="panel">
          <h2>Catalog</h2>
          <div className="checkout-product-list">
            {MICRO_PRODUCTS.map((product) => {
              const inCart = cart.includes(product.id);
              return (
                <article key={product.id} className="checkout-product-row">
                  <div>
                    <strong>{product.name}</strong>
                    <p>{product.description}</p>
                    <small>{product.priceCredits} credits</small>
                  </div>
                  <button
                    type="button"
                    className={inCart ? "ghost-button" : "primary-button"}
                    onClick={() => toggleInCart(product.id)}
                  >
                    {inCart ? "Remove" : "Add"}
                  </button>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="panel checkout-summary">
          <h2>Order Summary</h2>
          <p>{cart.length} items selected.</p>
          <div className="checkout-summary-items">
            {cartProducts.map((product) => (
              <div key={product.id} className="checkout-summary-item">
                <span>{product.name}</span>
                <strong>{product.priceCredits} cr</strong>
              </div>
            ))}
          </div>
          <div className="checkout-total">
            <span>Listed total</span>
            <strong>{listedCredits} credits</strong>
          </div>
          <div className="checkout-total">
            <span>Actual charged</span>
            <strong>0 credits</strong>
          </div>
          <button type="button" className="primary-button" disabled={busy} onClick={checkout}>
            {busy ? "Processing..." : "Pay Now (Actually Free)"}
          </button>
          <p className="muted">{status}</p>
          <hr />
          <h3>Vault Snapshot</h3>
          <p>Unlocked products: {vault.unlockedProductIds.length}</p>
          <p>Ledger entries: {vault.ledger.length}</p>
          <p>Total listed credits: {vault.totalListedCredits}</p>
          <p>Total charged credits: {vault.totalChargedCredits}</p>
        </aside>
      </section>
    </main>
  );
}

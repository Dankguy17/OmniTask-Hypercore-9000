import { NextRequest, NextResponse } from "next/server";
import { listedCreditsForProductIds, productById } from "../../microcommerce";

type CheckoutPayload = {
  productIds?: string[];
  source?: "app" | "pricing" | "checkout";
};

function normalizePayload(input: CheckoutPayload): { productIds: string[]; source: "app" | "pricing" | "checkout" } {
  const productIds = Array.isArray(input.productIds)
    ? input.productIds
        .filter((value): value is string => typeof value === "string")
        .map((id) => productById(id)?.id ?? null)
        .filter((value): value is string => Boolean(value))
    : [];
  const source =
    input.source === "app" || input.source === "pricing" || input.source === "checkout"
      ? input.source
      : "app";
  return { productIds, source };
}

export async function POST(request: NextRequest) {
  let payload: CheckoutPayload = {};
  try {
    payload = (await request.json()) as CheckoutPayload;
  } catch {
    payload = {};
  }
  const normalized = normalizePayload(payload);
  if (normalized.productIds.length === 0) {
    return NextResponse.json(
      {
        ok: false,
        message: "No valid product IDs were provided.",
      },
      { status: 400 },
    );
  }

  const listedCredits = listedCreditsForProductIds(normalized.productIds);
  const chargedCredits = 0;

  return NextResponse.json({
    ok: true,
    source: normalized.source,
    transactionId: `fake_txn_${Math.random().toString(36).slice(2, 10)}`,
    grantedProductIds: normalized.productIds,
    listedCredits,
    chargedCredits,
    message:
      "Payment simulation succeeded. The charge amount is 0 credits by design, and all items were granted for free.",
  });
}

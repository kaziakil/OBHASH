# Plan 12: Plans, checkout and purchase history

**Not built, and ignored for now** (owner, 24 Dec 2026). Part 1 is ready when wanted. Part 2, real payments, is on hold since 23 Dec 2026. Shared rules: [init.md](init.md).

## What is static today

- Every learner sees the same sample order, `OBH-2026-0001`, from `store/data/orders.json`.
- `/plans` always shows "Plus · full access".
- The checkout in [plans/view.tsx](../../../app/(learner)/plans/view.tsx) only shows messages. No order is saved.
- No feature is limited by plan.
- Prices are written by hand in five places: `/plans`, `components/landing/v4/pricing.tsx`, `components/landing/v4/panels.tsx`, `components/docs/docs-sections.tsx` and `app/api/assistant/route.ts`.

## Part 1: an honest page

- [ ] Put plans and prices in one file, `lib/plans.ts`, and use it in all five places
- [ ] `/plans` says everything is free for now, with prices marked "planned" and no payment form
- [ ] Remove the shared order: `orders.json`, `getOrders()` and `useOrders()`
- [ ] Check the terms, pricing page and assistant again

**Done when**

- [ ] A new learner sees no order, no "Plus" label and no payment form
- [ ] Each price is in `lib/plans.ts` only

## Part 2: payments (on hold)

1. The browser sends a plan ID and coupon. The server sets the price and saves a `PENDING` order.
2. A total of 0 is marked `PAID`. Otherwise the learner pays on UddoktaPay (`POST /api/checkout-v2`).
3. On return, the server calls `POST /api/verify-payment`. The order becomes `PAID` only if the status is `COMPLETED` and the amount and order ID match.
4. A webhook and a "Check my payment" button run the same check. Repeating it changes nothing.
5. `planOf(learnerId)` on the server is the only place that decides access.

Needs an `Order` table (number, learner, plan, price, coupon, total, status, mode, unique invoice ID, access dates) and routes to list, create and check orders. Do not save wallet numbers.

- [ ] Settle the plan rules (decision 3)
- [ ] Add `Order`, `planOf()` and coupon orders
- [ ] Make one sandbox payment by hand and note the real replies
- [ ] Add checkout, return check, button and webhook
- [ ] Add `UDDOKTAPAY_BASE_URL` and `UDDOKTAPAY_API_KEY`
- [ ] Update the privacy page, terms and data download
- [ ] Add plan limits, one feature at a time
- [ ] Switch to a live key

**Done when**

- [ ] A changed price or made-up coupon has no effect
- [ ] A paid order opens access once, also after a reload or repeated webhook
- [ ] A cancelled, pending or wrong-amount payment opens nothing
- [ ] A learner cannot see another learner's order

## Risks

- If the provider is down, keep the order `PENDING`. Never mark it failed on a network error.
- Payment records may have to be kept by law. Ask an accountant or lawyer before deleting them with an account.
- Do not sell a "verified" result before the marking is checked ([todo.md](../todo.md)).
- Not verified: the provider's fee and how refunds work. Nothing renews by itself.

## Decisions for the owner

1. **Do judges need the demo order?** See the FR-17 note in [requirements.md](../../product/requirements.md). Recommended: no, or show it only on the demo account.
2. **Show planned prices now?** Recommended: yes, marked "planned".
3. **Pass or Plus?** See [business-model.md](../../business/business-model.md). Recommended: put the report in Plus, and make the pass cheaper than a month of Plus.
4. **Start Part 2?** Recommended: not yet.

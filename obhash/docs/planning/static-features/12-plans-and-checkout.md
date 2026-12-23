# Plan 12: Plans, checkout and purchase history

Status: not built, 24 Dec 2026. Part 1 can start now. **Part 2 is on hold:** on 23 Dec 2026 the owner decided not to take real payments for now.

Shared rules and build order: [init.md](init.md).

## What is static today

- **One order for everybody.** `getOrders()` in [store/api/index.ts](../../../store/api/index.ts) returns `store/data/orders.json`, so every learner sees order `OBH-2026-0001` as their own: Plus, yearly, paid by coupon.
- **The plan label is fixed text.** The sidebar in [learner-shell.tsx](../../../components/app/learner-shell.tsx) always says "Plus · full access".
- **The checkout does nothing.** In [plans/view.tsx](../../../app/(learner)/plans/view.tsx) the price, coupon and fee are in browser code. "Pay" only shows a message. "Complete with coupon" says an order is recorded, but none is.
- **Nothing is locked.** I found no code that limits a feature by plan.
- **Prices are written by hand in five places:** the plans page, the landing pricing page (`components/landing/v4/pricing.tsx`), the landing questions (`components/landing/v4/panels.tsx`), `/docs` (`components/docs/docs-sections.tsx`) and the assistant's instructions (`app/api/assistant/route.ts`).

## What the learner gets

**Part 1, now:** an honest page. Everything is free, no payment is taken, and future prices are marked "planned". There is no order they did not make.

**Part 2, if approved:** they buy a plan, pay on the provider's page, come back, and see their own order. Access opens only after our server has checked the payment.

## How it works

### Part 1: honest page

1. Put plan names, prices and features in one file, `lib/plans.ts`. All five places read it.
2. `/plans` says: "Everything is free for now. We don't take payments yet." Planned prices stay visible, with no buy button, coupon box or payment form.
3. Remove the purchase history and `orders.json`. The sidebar says "Free · everything open".
4. Update the terms page, which today describes paid features and unlocking after payment.

### Part 2: sandbox, then real payments (on hold)

1. The browser sends only a plan ID and an optional coupon. The server looks up the price and the coupon.
2. The server saves an `Order` as `PENDING`, with the price at that moment.
3. If the total is 0, the server marks it `PAID` and skips the provider.
4. Otherwise it calls UddoktaPay `POST /api/checkout-v2` with name, email, amount, our order ID in `metadata`, and the return addresses. The learner goes to the `payment_url` in the reply.
5. The learner comes back with an `invoice_id`. This proves nothing by itself, so the server calls `POST /api/verify-payment`.
6. The order becomes `PAID` only if the status is `COMPLETED`, the amount matches, and the order ID in `metadata` is this order. `PENDING` stays pending. `ERROR` opens nothing.
7. The change to `PAID` happens once, with an update that requires `status = PENDING`. A page reload or a repeated webhook changes nothing.
8. A webhook runs the same check, for learners who close the page. It also checks the API key header. The provider's docs say sandbox webhooks are sent only by hand, so a "Check my payment" button does the same work.

**One place decides access.** `planOf(learnerId)` in `lib/plans-server.ts` reads paid orders that have not ended. Routes ask it for limits, and no page decides alone. While payments are off, it returns full access for everyone.

## Database

Part 1 needs no table. Part 2 adds:

```prisma
model Order {
  id            String         @id @default(uuid(7))
  /// Shown to the learner, such as OBH-2027-0001
  number        String         @unique
  learnerId     String
  learner       LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  /// pass | plus_month | plus_year
  planId        String
  /// Whole units of local currency, copied from lib/plans.ts when the order is made
  listPrice     Int
  couponCode    String?
  couponPercent Int            @default(0)
  total         Int
  /// PENDING | PAID | FAILED | CANCELLED | REFUNDED
  status        String         @default("PENDING")
  /// sandbox | live | coupon
  mode          String
  invoiceId     String?        @unique
  paidAt        DateTime?
  accessFrom    DateTime?
  accessTo      DateTime?
  createdAt     DateTime       @default(now())

  @@index([learnerId, status])
}
```

`LearnerProfile` also gets `orders Order[]`. Coupons stay in server code, not a table, until there are many. We do not save the payer's wallet number or transaction details.

## API

Part 2 only.

| Route | Who | Does |
|---|---|---|
| `GET /api/orders` | Learner | Their own orders |
| `POST /api/orders` | Learner | Checks plan and coupon, saves the order, returns the payment address or "paid by coupon" |
| `POST /api/orders/[id]/check` | Learner | Verifies their own payment. Used on return and by the button |
| `POST /api/orders/webhook` | Provider | Same check. Needs the API key header, no sign-in |

## Files to change

| File | Part | Change |
|---|---|---|
| `lib/plans.ts` (new) | 1 | Plan names, prices, features |
| `app/(learner)/plans/view.tsx` | 1, then 2 | Honest page, later the real checkout and history |
| `components/app/learner-shell.tsx` | 1 | Real plan label |
| `components/landing/v4/pricing.tsx`, `panels.tsx`, `components/docs/docs-sections.tsx` | 1 | Read prices from `lib/plans.ts`, say "planned" |
| `app/api/assistant/route.ts` | 1 | Price line built from `lib/plans.ts`, says all is free now |
| `app/terms/page.tsx`, `app/pricing/page.tsx` | 1 | Match what is true today |
| `store/data/orders.json`, `getOrders()`, `useOrders()` | 1 | Remove. Part 2 adds the two functions back, on the API |
| `lib/plans-server.ts`, `lib/payments/uddoktapay.ts`, `app/api/orders/**` (new) | 2 | Access, provider calls, routes |
| `prisma/schema.prisma`, `lib/profile/export.ts`, privacy page | 2 | Table, download, and what the provider receives |

## Build steps

Part 1:

- [ ] Add `lib/plans.ts` and use it in all five places
- [ ] Make `/plans` honest and remove the fake checkout
- [ ] Remove the shared order and fix the sidebar label
- [ ] Update terms, pricing page text and the assistant

Part 2, only after the owner says yes:

- [ ] Settle the plan rules (see Decisions)
- [ ] Add `Order`, `planOf()` and coupon orders, with no provider
- [ ] Make one sandbox payment by hand and write down the real replies
- [ ] Add checkout, return check, "Check my payment" and the webhook
- [ ] Add `UDDOKTAPAY_BASE_URL` and `UDDOKTAPAY_API_KEY` to `.env.example` and Vercel, with sandbox values for preview
- [ ] Update the privacy page, terms and data download
- [ ] Add plan limits to the features, one at a time
- [ ] Switch to a live key

## Limits and risks

| Risk | What we do |
|---|---|
| A learner changes the price in the browser | The server ignores prices from the browser |
| An old invoice is used for another order | Match the order ID and amount, and `invoiceId` is unique |
| The provider is down after payment | The order stays `PENDING` and can be checked again. Never mark it failed on a network error |
| Personal data goes to another company | Send only name and email. Say so beside the pay button and on the privacy page |
| "Delete my CV and data" also deletes orders | Correct for a sandbox. Real payment records may have to be kept by law, so ask an accountant or lawyer first |
| Selling a "verified" result that is not reliable | Do not sell it before written answers are marked properly ([todo.md](../todo.md), step 3) |

**Not verified:** the provider's fee, its refund process, and how it reports a refund. Renewals are also open: this plan sells fixed periods, and nothing renews by itself.

## Decisions for the owner

1. **Do judges need the demo Plus order?** [requirements.md](../../product/requirements.md) (FR-17) says it shows how full access was given. **Recommended:** no. Remove it, because every real learner sees it as theirs. If judges need it, show it only on the demo account and label it "Demo order".
2. **Show planned prices now?** **Recommended:** yes, marked "planned", because they explain the business model.
3. **Fix the plan rules before Part 2.** [business-model.md](../../business/business-model.md) lists two problems. The pass costs more than a month of Plus, and Plus includes re-tests but not the verified report. **Recommended:** put the report in Plus, and make the pass cheaper than one month of Plus.
4. **Start Part 2?** **Recommended:** not yet. Wait until the result page is real and learners ask for it.

## Done when

Part 1:

- [ ] A new learner sees no order, no "Plus" label and no payment form
- [ ] A search of the code finds each price only in `lib/plans.ts`
- [ ] The assistant, asked about price, says everything is free now

Part 2:

- [ ] A changed price or a made-up coupon in the request has no effect
- [ ] A completed sandbox payment opens access once, also after a reload and a repeated webhook
- [ ] A cancelled, pending or wrong-amount payment opens nothing
- [ ] One learner cannot see or check another learner's order

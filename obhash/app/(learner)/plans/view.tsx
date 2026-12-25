"use client";

import { useState } from "react";
import { CheckIcon } from "lucide-react";
import { DemoBadge, PageHeader } from "@/components/app/ui-bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useOrders } from "@/store/queries";
import { DAILY_INTERVIEWS } from "@/lib/interview/shared";

// TODO move to store/data
const PASS_PRICE = 499;
const COUPONS: Record<string, number> = { HACKATHON100: 100 };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const fmtDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return `${d} ${MONTHS[m - 1]} ${y}`;
};
const taka = (n: number) => `৳${n.toLocaleString("en-US")}`;

const COMPARE: [string, string, string, string][] = [
  ["Planned price", "Free", `${taka(499)} once`, `${taka(299)} / month or ${taka(1999)} / year`],
  ["Target roles", "One", "One", "Up to 3"],
  ["Coach, AI replies a day", "20", "20", "20"],
  ["Mock interviews in 24 hours", `${DAILY_INTERVIEWS}`, `${DAILY_INTERVIEWS}`, `${DAILY_INTERVIEWS}`],
  ["Re-assessment", "—", "One AI-free re-assessment", "Included"],
  ["Uplift report", "—", "Yes", "Yes"],
];

function Feature({ children }: { children: React.ReactNode }) {
  return <li className="flex items-start gap-2 text-sm"><CheckIcon className="mt-0.5 size-4 shrink-0 text-primary" /> {children}</li>;
}

export default function PlansPage() {
  const orders = useOrders();
  const [method, setMethod] = useState("wallet");
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<string | null>(null);
  const [couponError, setCouponError] = useState("");
  const [result, setResult] = useState("");

  const active = orders.data?.find((o) => o.status === "Active");
  const percent = applied ? COUPONS[applied] : 0;
  const fee = 0; // TODO move to store/data: the real fee comes from the payment provider
  const discounted = Math.round(PASS_PRICE * (1 - percent / 100));
  const total = discounted === 0 ? 0 : discounted + fee;

  function applyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    setResult("");
    if (COUPONS[c] !== undefined) { setApplied(c); setCouponError(""); }
    else { setApplied(null); setCouponError("This coupon code is not valid."); }
  }
  function pay() {
    setResult(total === 0
      ? `Paid via coupon ${applied}. The total is ${taka(0)}, so the payment page is skipped and the order is recorded with its coupon.`
      : "Sandbox only, no real payment. Nothing was charged and nothing was unlocked.");
  }

  return (
    <div className="w-full">
      <PageHeader
        eyebrow="Plans"
        title="Plans"
        intro="Learning stays free. We do not take real payments yet: the prices are planned, and the plan, checkout and orders on this page are samples."
        actions={<DemoBadge>Sandbox checkout, no real money</DemoBadge>}
      />

      {active && (
        <section className="mb-6 border border-primary/40 bg-primary/5 p-4" aria-label="Sample plan">
          <p className="text-xs font-medium uppercase tracking-wide text-primary">Sample plan</p>
          <h2 className="font-heading text-lg font-semibold">{active.item} · full access</h2>
          <p className="text-sm">
            Everything is open to everyone for now. In this sample, access runs until <strong>{fmtDate(active.accessTo)}</strong>. Activated with coupon {active.coupon} ({active.couponPercent}% off).
          </p>
          <a href="#history" className="mt-2 inline-block text-sm text-primary underline underline-offset-4">See the sample order</a>
        </section>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <article className="flex flex-col gap-3 border bg-card p-5">
          <h2 className="font-heading font-semibold">Free</h2>
          <p className="font-heading text-3xl font-bold">{taka(0)}</p>
          <ul className="grid gap-2">
            <Feature>CV gap analysis for one role</Feature>
            <Feature>Baseline assessment and learning path</Feature>
            <Feature>Coach, 20 AI replies a day</Feature>
            <Feature>{DAILY_INTERVIEWS} mock interviews in 24 hours</Feature>
          </ul>
          <p className="mt-auto text-sm text-muted-foreground">Included in your plan</p>
        </article>
        <article className="flex flex-col gap-3 border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading font-semibold">Readiness pass</h2>
            <span className="text-xs text-muted-foreground">Included in Plus</span>
          </div>
          <p className="font-heading text-3xl font-bold">{taka(499)} <span className="text-sm font-normal text-muted-foreground">once</span></p>
          <ul className="grid gap-2">
            <Feature>One AI-free re-assessment</Feature>
            <Feature>Uplift report</Feature>
            <Feature>No subscription</Feature>
          </ul>
          <Button className="mt-auto" variant="outline" nativeButton={false} render={<a href="#pay" />}>Try the demo checkout</Button>
        </article>
        <article className="flex flex-col gap-3 border-2 border-primary bg-card p-5">
          <h2 className="font-heading font-semibold">Plus</h2>
          <p className="font-heading text-3xl font-bold">{taka(299)} <span className="text-sm font-normal text-muted-foreground">/ month</span></p>
          <p className="text-sm text-muted-foreground">or {taka(1999)} / year (about 5 months free)</p>
          <ul className="grid gap-2">
            <Feature>Up to 3 target roles</Feature>
            <Feature>Re-assessments included</Feature>
            <Feature>Coach and mock interviews, with the same daily limits as Free</Feature>
          </ul>
          {active && <p className="mt-auto text-sm font-medium text-primary">Sample plan · until {fmtDate(active.accessTo)}</p>}
        </article>
      </div>

      <section className="mt-8" aria-labelledby="pl-compare">
        <h2 id="pl-compare" className="mb-2 font-heading text-lg font-semibold">Compare plans</h2>
        <div className="overflow-x-auto border bg-card">
          <Table>
            <TableHeader><TableRow><TableHead>Feature</TableHead><TableHead>Free</TableHead><TableHead>Readiness pass</TableHead><TableHead>Plus</TableHead></TableRow></TableHeader>
            <TableBody>
              {COMPARE.map((r) => (
                <TableRow key={r[0]}>
                  <TableCell className="font-medium whitespace-normal">{r[0]}</TableCell>
                  {r.slice(1).map((c, i) => <TableCell key={i} className="whitespace-normal">{c}</TableCell>)}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      <section id="pay" className="mt-8 grid gap-6 border bg-card p-5 md:grid-cols-2" aria-labelledby="pl-pay">
        <div className="grid content-start gap-4">
          <div>
            <h2 id="pl-pay" className="font-heading text-lg font-semibold">Pay for the readiness pass</h2>
            <p className="text-sm text-muted-foreground">Prices are in local currency. Everything is already open; this form only shows how a payment will work.</p>
          </div>
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium">Payment method</legend>
            <RadioGroup value={method} onValueChange={(v) => setMethod(String(v))}>
              <label className="flex items-center gap-2 border p-2 text-sm"><RadioGroupItem value="wallet" /> Mobile wallet (bKash, Nagad, Rocket)</label>
              <label className="flex items-center gap-2 border p-2 text-sm"><RadioGroupItem value="card" /> Card or internet banking</label>
            </RadioGroup>
          </fieldset>
          <p className="text-xs text-muted-foreground">You will finish payment on the UddoktaPay sandbox page, then come back here. The pass unlocks only after the payment is verified.</p>
        </div>

        <div className="grid content-start gap-3">
          <h3 className="font-heading font-semibold">Order summary</h3>
          <dl className="text-sm">
            <div className="flex justify-between gap-4 border-b py-2"><dt>Readiness pass</dt><dd className="text-right">{taka(PASS_PRICE)}</dd></div>
            {applied && <div className="flex justify-between gap-4 border-b py-2"><dt>Coupon {applied}</dt><dd className="text-right">−{percent}% (−{taka(PASS_PRICE - discounted)})</dd></div>}
            <div className="flex justify-between gap-4 border-b py-2"><dt>Fees</dt><dd className="text-right">{taka(fee)} (confirmed by the provider)</dd></div>
            <div className="flex justify-between gap-4 py-2 font-semibold"><dt>Total</dt><dd className="text-right">{taka(total)}</dd></div>
          </dl>
          <form onSubmit={applyCoupon} className="flex items-end gap-2">
            <div className="grid flex-1 gap-1.5">
              <Label htmlFor="pl-coupon">Coupon code</Label>
              <Input id="pl-coupon" value={code} onChange={(e) => setCode(e.target.value)} placeholder="HACKATHON100" aria-invalid={couponError ? true : undefined} aria-describedby={couponError ? "pl-coupon-err" : undefined} />
            </div>
            <Button type="submit" variant="outline">Apply</Button>
          </form>
          <p role="status" className="sr-only">{applied ? `Coupon ${applied} applied. The total is ${taka(total)}.` : ""}</p>
          {couponError && <p id="pl-coupon-err" role="alert" className="text-sm text-destructive">{couponError}</p>}
          <Button onClick={pay}>{total === 0 ? "Complete with coupon" : "Pay (sandbox)"}</Button>
          <div aria-live="polite" aria-atomic="true" className="empty:absolute">{result && <p className="border border-dashed p-3 text-sm">{result}</p>}</div>
          <p className="text-xs text-muted-foreground">Cancel anytime before paying; nothing is unlocked or charged. <DemoBadge /></p>
        </div>
      </section>

      <section id="history" className="mt-8" aria-labelledby="pl-hist">
        <h2 id="pl-hist" className="mb-2 font-heading text-lg font-semibold">Purchase history (sample)</h2>
        <div className="overflow-x-auto border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                {["Date", "Order", "Item", "Price", "Coupon", "Paid", "Method", "Status", "Access"].map((h) => <TableHead key={h}>{h}</TableHead>)}
              </TableRow>
            </TableHeader>
            <TableBody>
              {(orders.data ?? []).map((o) => (
                <TableRow key={o.id}>
                  <TableCell>{fmtDate(o.date)}</TableCell>
                  <TableCell>{o.id}</TableCell>
                  <TableCell>{o.item}</TableCell>
                  <TableCell>{taka(o.listPrice)}</TableCell>
                  <TableCell>{o.coupon} −{o.couponPercent}% (−{taka(Math.round(o.listPrice * o.couponPercent / 100))})</TableCell>
                  <TableCell>{taka(o.paid)}</TableCell>
                  <TableCell>{o.method}</TableCell>
                  <TableCell>{o.status}</TableCell>
                  <TableCell>{fmtDate(o.accessFrom)} → {fmtDate(o.accessTo)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">A {taka(0)} order skips the payment page. It is still recorded with its coupon, so every plan change can be tracked.</p>
      </section>
    </div>
  );
}

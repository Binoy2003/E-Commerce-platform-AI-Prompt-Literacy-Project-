"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Check, ShieldCheck, Truck } from "lucide-react";
import {
  getDivisions,
  getDistrictsByDivision,
  getUpazilasByDistrict,
} from "@/lib/bd-geo";
import {
  BD_FREE_SHIPPING_THRESHOLD_PAISA,
  estimateBdShippingPaisa,
  formatPaisaToBdt,
  isValidBdPhone,
} from "@/lib/format";
import { useBag } from "@/components/BagContext";

export interface SessionUser {
  id: string;
  email?: string | null;
  name?: string | null;
  role?: string;
}

export function CheckoutView({
  locale,
  sessionUser,
}: {
  locale: "en" | "bn";
  sessionUser: SessionUser | null;
}) {
  const tCheckout = useTranslations("checkout");
  const tBag = useTranslations("bag");
  const router = useRouter();
  const { bag, bagSubtotal, clearBag } = useBag();

  const [formData, setFormData] = useState({
    email: "",
    phone: "",
    recipientName: "",
    division: "",
    district: "",
    upazila: "",
    address: "",
    postcode: "",
  });
  const [shippingMethod, setShippingMethod] = useState("standard");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [guestToken, setGuestToken] = useState<string>("");

  // Pre-fill if user is logged in
  useEffect(() => {
    if (sessionUser && sessionUser.email) {
      setFormData((prev) => ({ ...prev, email: sessionUser.email || "" }));
    }
  }, [sessionUser]);

  // Validate form
  function validateForm() {
    const newErrors: Record<string, string> = {};

    if (!formData.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = tCheckout("emailRequired");
    }
    if (!formData.phone || !isValidBdPhone(formData.phone)) {
      newErrors.phone = tCheckout("phoneRequired");
    }
    if (!formData.recipientName || formData.recipientName.trim().length < 2) {
      newErrors.recipientName = tCheckout("nameRequired");
    }
    if (!formData.division) {
      newErrors.division =
        locale === "bn" ? "দয়া করে বিভাগ নির্বাচন করুন" : "Please select a division";
    }
    if (!formData.district) {
      newErrors.district = tCheckout("districtRequired");
    }
    if (!formData.upazila) {
      newErrors.upazila = tCheckout("upazilaRequired");
    }
    if (!formData.address || formData.address.trim().length < 5) {
      newErrors.address = tCheckout("addressRequired");
    }
    if (!formData.postcode || formData.postcode.trim().length < 4) {
      newErrors.postcode = tCheckout("postcodeRequired");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  const divisions = useMemo(() => getDivisions(), []);
  const districts = useMemo(
    () => (formData.division ? getDistrictsByDivision(formData.division) : []),
    [formData.division]
  );
  const upazilas = useMemo(
    () =>
      formData.division && formData.district
        ? getUpazilasByDistrict(formData.division, formData.district)
        : [],
    [formData.division, formData.district]
  );

  // Align per-seller shipping calculation with BagDrawer & /api/checkout
  const shippingCost = useMemo(() => {
    if (!formData.division || !formData.district || bag.length === 0) {
      return 0;
    }
    const est = estimateBdShippingPaisa(
      formData.division,
      formData.district,
      formData.upazila
    );
    const subtotalsBySeller = new Map<string, number>();
    for (const item of bag) {
      const sellerKey =
        item.sellerSlug ?? item.product.sellerSlug ?? item.product.makerEn ?? "unknown";
      subtotalsBySeller.set(
        sellerKey,
        (subtotalsBySeller.get(sellerKey) ?? 0) + item.unitPricePaisa * item.qty
      );
    }
    let totalShipping = 0;
    for (const sellerSubtotal of subtotalsBySeller.values()) {
      if (sellerSubtotal < BD_FREE_SHIPPING_THRESHOLD_PAISA) {
        totalShipping += est.feePaisa;
      }
    }
    return totalShipping;
  }, [bag, formData.division, formData.district, formData.upazila]);

  const totalWithShipping = bagSubtotal + shippingCost;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validateForm()) return;
    if (bag.length === 0) {
      router.push(`/${locale}/shop`);
      return;
    }

    setBusy(true);
    setErrors({});

    try {
      const response = await fetch(`/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          locale,
          ...formData,
          shippingMethod,
          paymentMethod,
          bagItems: bag.map((item) => ({
            productId: item.product.id,
            productSlug: item.product.slug,
            sku: item.sku,
            variantLabelEn: item.variantLabelEn,
            variantLabelBn: item.variantLabelBn,
            quantity: item.qty,
            unitPricePaisa: item.unitPricePaisa,
            sellerSlug: item.sellerSlug,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ general: data.error || tCheckout("orderError") });
        setBusy(false);
        return;
      }

      setOrderNumber(data.orderNumber);
      setGuestToken(data.guestToken);
      clearBag();
    } catch {
      setErrors({ general: tCheckout("orderError") });
    } finally {
      setBusy(false);
    }
  }

  if (orderNumber) {
    return (
      <div className="min-h-screen bg-bg text-ink pb-16">
        <header className="haat-glass sticky top-0 z-40 border-b">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <h1 className="font-display text-xl font-medium text-ink">
              {tCheckout("orderSuccessTitle")}
            </h1>
            <button
              onClick={() => router.push(`/${locale}/track?order=${orderNumber}&token=${guestToken}`)}
              className="haat-press inline-flex min-h-[44px] items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
            >
              {tCheckout("trackOrder")}
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-3xl px-4 py-12">
          <div className="haat-glass rounded-2xl border p-8 text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-success/15 text-success">
              <Check className="h-8 w-8" />
            </div>
            <h2 className="font-display text-3xl font-medium text-ink">
              {tCheckout("orderSuccessTitle")}
            </h2>
            <p className="mt-2 text-ink-muted">
              {tCheckout("orderSuccessBody")}
            </p>
            <p className="mt-4 text-2xl font-semibold text-ink">
              #{orderNumber}
            </p>
            <p className="mt-2 text-sm text-ink-muted">
              {tCheckout("orderTrackingToken", { token: guestToken })}
            </p>
            <div className="mt-8 space-y-3">
              <button
                onClick={() => router.push(`/${locale}/track?order=${orderNumber}&token=${guestToken}`)}
                className="haat-press w-full min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-fg hover:bg-primary-hover"
              >
                {tCheckout("trackOrder")}
              </button>
              <button
                onClick={() => router.push(`/${locale}/shop`)}
                className="haat-press w-full min-h-[44px] items-center justify-center rounded-md border border-border bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-warm"
              >
                {tCheckout("continueShopping")}
              </button>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg text-ink pb-16">
      <header className="haat-glass sticky top-0 z-40 border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <h1 className="font-display text-xl font-medium text-ink">
            {tCheckout("title")}
          </h1>
          {sessionUser && (
            <p className="text-xs text-ink-muted">
              {sessionUser.email}
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2">
            {/* Contact Info */}
            <section className="haat-glass mb-6 rounded-2xl border p-6">
              <h2 className="font-display text-xl font-medium text-ink">
                {tCheckout("contactInfo")}
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-ink">
                    {tCheckout("email")}
                  </label>
                  <input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, email: e.target.value }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.email ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                    placeholder="you@example.com"
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-danger">{errors.email}</p>
                  )}
                </div>
                {sessionUser && (
                  <div>
                    <label className="block text-xs font-medium text-ink">
                      {tCheckout("loggedInAs")}
                    </label>
                    <p className="mt-1 min-h-[44px] w-full rounded-md border border-border bg-surface px-3 text-sm text-ink">
                      {sessionUser.email}
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Shipping Address */}
            <section className="haat-glass mb-6 rounded-2xl border p-6">
              <div className="flex items-center gap-2">
                <Truck className="h-5 w-5 text-primary" />
                <h2 className="font-display text-xl font-medium text-ink">
                  {tCheckout("shippingAddress")}
                </h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label htmlFor="recipientName" className="block text-xs font-medium text-ink">
                    {tCheckout("recipientName")}
                  </label>
                  <input
                    id="recipientName"
                    type="text"
                    value={formData.recipientName}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, recipientName: e.target.value }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.recipientName ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                    placeholder="Full name"
                  />
                  {errors.recipientName && (
                    <p className="mt-1 text-xs text-danger">{errors.recipientName}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="phone" className="block text-xs font-medium text-ink">
                    {tCheckout("phone")}
                  </label>
                  <input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, phone: e.target.value }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.phone ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                    placeholder="+8801XXXXXXXXX"
                  />
                  {errors.phone && (
                    <p className="mt-1 text-xs text-danger">{errors.phone}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="postcode" className="block text-xs font-medium text-ink">
                    {tCheckout("postcode")}
                  </label>
                  <input
                    id="postcode"
                    type="text"
                    value={formData.postcode}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, postcode: e.target.value }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.postcode ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                    placeholder="1234"
                  />
                  {errors.postcode && (
                    <p className="mt-1 text-xs text-danger">{errors.postcode}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="division" className="block text-xs font-medium text-ink">
                    {tCheckout("division")}
                  </label>
                  <select
                    id="division"
                    value={formData.division}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        division: e.target.value,
                        district: "",
                        upazila: "",
                      }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.division ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                  >
                    <option value="">
                      {locale === "bn" ? "বিভাগ নির্বাচন করুন" : "Select division"}
                    </option>
                    {divisions.map((div) => (
                      <option key={div.name_en} value={div.name_en}>
                        {locale === "bn" ? div.name_bn : div.name_en}
                      </option>
                    ))}
                  </select>
                  {errors.division && (
                    <p className="mt-1 text-xs text-danger">{errors.division}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="district" className="block text-xs font-medium text-ink">
                    {tCheckout("district")}
                  </label>
                  <select
                    id="district"
                    value={formData.district}
                    disabled={!formData.division}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        district: e.target.value,
                        upazila: "",
                      }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.district ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink disabled:opacity-50`}
                  >
                    <option value="">
                      {locale === "bn" ? "জেলা নির্বাচন করুন" : "Select district"}
                    </option>
                    {districts.map((d) => (
                      <option key={d.name_en} value={d.name_en}>
                        {locale === "bn" ? d.name_bn : d.name_en}
                      </option>
                    ))}
                  </select>
                  {errors.district && (
                    <p className="mt-1 text-xs text-danger">{errors.district}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="upazila" className="block text-xs font-medium text-ink">
                    {tCheckout("upazila")}
                  </label>
                  <select
                    id="upazila"
                    value={formData.upazila}
                    disabled={!formData.district}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, upazila: e.target.value }))
                    }
                    className={`haat-field mt-1 min-h-[44px] w-full rounded-md border ${
                      errors.upazila ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink disabled:opacity-50`}
                  >
                    <option value="">
                      {locale === "bn" ? "উপজেলা নির্বাচন করুন" : "Select upazila"}
                    </option>
                    {upazilas.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  {errors.upazila && (
                    <p className="mt-1 text-xs text-danger">{errors.upazila}</p>
                  )}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="address" className="block text-xs font-medium text-ink">
                    {tCheckout("address")}
                  </label>
                  <textarea
                    id="address"
                    rows={3}
                    value={formData.address}
                    onChange={(e) =>
                      setFormData((prev) => ({ ...prev, address: e.target.value }))
                    }
                    className={`haat-field mt-1 w-full rounded-md border ${
                      errors.address ? "border-danger" : "border-border"
                    } bg-bg px-3 text-sm text-ink`}
                    placeholder="House, Road, Area..."
                  />
                  {errors.address && (
                    <p className="mt-1 text-xs text-danger">{errors.address}</p>
                  )}
                </div>
              </div>
            </section>

            {/* Shipping & Payment */}
            <section className="haat-glass mb-6 rounded-2xl border p-6">
              <h2 className="font-display text-xl font-medium text-ink">
                {tCheckout("shippingPayment")}
              </h2>
              <div className="mt-4 space-y-4">
                <div>
                  <label className="block text-xs font-medium text-ink">
                    {tCheckout("shippingMethod")}
                  </label>
                  <div className="mt-2 space-y-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-bg p-3">
                      <input
                        type="radio"
                        name="shipping"
                        value="standard"
                        checked={shippingMethod === "standard"}
                        onChange={(e) => setShippingMethod(e.target.value)}
                        className="h-4 w-4 text-primary"
                      />
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {tCheckout("standardDelivery")}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {tCheckout("standardDeliveryDesc")}
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-ink">
                    {tCheckout("paymentMethod")}
                  </label>
                  <div className="mt-2 space-y-2">
                    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-bg p-3">
                      <input
                        type="radio"
                        name="payment"
                        value="cod"
                        checked={paymentMethod === "cod"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="h-4 w-4 text-primary"
                      />
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {tCheckout("openBoxCod")}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {tCheckout("openBoxCodDesc")}
                        </p>
                      </div>
                    </label>
                    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-bg p-3">
                      <input
                        type="radio"
                        name="payment"
                        value="bkash"
                        checked={paymentMethod === "bkash"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="h-4 w-4 text-primary"
                      />
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {tCheckout("bkash")}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {tCheckout("bkashDesc")}
                        </p>
                      </div>
                    </label>
                    <label className="flex cursor-pointer items-center gap-3 rounded-md border border-border bg-bg p-3">
                      <input
                        type="radio"
                        name="payment"
                        value="sslcommerz"
                        checked={paymentMethod === "sslcommerz"}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="h-4 w-4 text-primary"
                      />
                      <div>
                        <p className="text-sm font-medium text-ink">
                          {tCheckout("sslcommerz")}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {tCheckout("sslcommerzDesc")}
                        </p>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </section>

            {errors.general && (
              <div
                role="alert"
                className="haat-toast rounded-lg border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-danger"
              >
                {errors.general}
              </div>
            )}

            <button
              type="submit"
              disabled={busy || bag.length === 0}
              onClick={handleSubmit}
              className="haat-press w-full min-h-[56px] items-center justify-center rounded-md bg-primary px-4 text-base font-medium text-primary-fg hover:bg-primary-disabled disabled:opacity-50"
            >
              {busy ? tCheckout("processing") : tCheckout("placeOrder")}
            </button>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <div className="haat-glass sticky top-24 rounded-2xl border p-6">
              <h3 className="font-display text-lg font-medium text-ink">
                {tCheckout("orderSummary")}
              </h3>
              <div className="mt-4 space-y-3">
                {bag.map((item) => (
                  <div key={item.sku} className="flex gap-3 text-xs">
                    <div className="relative h-12 w-10 overflow-hidden rounded bg-surface-warm">
                      <Image
                        src={item.product.heroImage}
                        alt={item.product.titleEn}
                        fill
                        loading="lazy"
                        sizes="40px"
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-ink line-clamp-1">
                        {locale === "bn" ? item.product.titleBn : item.product.titleEn}
                      </p>
                      <p className="text-ink-muted">
                        {locale === "bn" ? item.variantLabelBn : item.variantLabelEn} × {item.qty}
                      </p>
                    </div>
                    <p className="tabular-price font-medium text-ink">
                      {formatPaisaToBdt(item.unitPricePaisa * item.qty, locale)}
                    </p>
                  </div>
                ))}
              </div>
              <div className="mt-4 border-t border-border pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-ink-muted">
                  <span>{tBag("subtotal")}</span>
                  <span className="tabular-price">
                    {formatPaisaToBdt(bagSubtotal, locale)}
                  </span>
                </div>
                <div className="flex justify-between text-ink-muted">
                  <span>{tCheckout("shipping")}</span>
                  <span className="tabular-price">
                    {shippingCost === 0
                      ? tBag("freeLabel")
                      : formatPaisaToBdt(shippingCost, locale)}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-ink">
                  <span>{tBag("total")}</span>
                  <span className="tabular-price text-lg">
                    {formatPaisaToBdt(totalWithShipping, locale)}
                  </span>
                </div>
              </div>
              <div className="mt-4 flex items-start gap-2 text-[11px] text-ink-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-success" />
                <span>{tCheckout("secureCheckout")}</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import { CreditCard, Lock, ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/empty-state";
import { Skeleton } from "@/components/ui/skeleton";
import { useCart } from "@/hooks/use-cart";
import { useAuth } from "@/hooks/use-auth";
import { useDebounce } from "@/hooks/use-debounce";
import {
  account,
  commerce,
  findCountry,
  findState,
  geo,
  lagosAreas,
  nonLagosStates,
  type DeliveryAddress,
} from "@/lib/api";
import { saveGuestSession } from "@/lib/guest-session";
import { cn, formatPrice } from "@/lib/utils";
import { imageSrc } from "@/lib/utils/product";

const LAGOS = "LAGOS";
const ADDRESS_TYPES = ["Home", "Office", "Other"];

interface Form {
  full_name: string;
  email: string;
  phone_no: string;
  country_id: string;
  /** Either "LAGOS" (then `lagos_area` picks the zone) or a state id. */
  state_choice: string;
  lagos_area: string;
  full_address: string;
  landmark: string;
  address_type: string;
}

const emptyForm: Form = {
  full_name: "",
  email: "",
  phone_no: "",
  country_id: "",
  state_choice: "",
  lagos_area: "",
  full_address: "",
  landmark: "",
  address_type: "Home",
};

export function CheckoutView() {
  const { user, isAuthenticated, hydrated } = useAuth();
  const { items, groups, subtotal, savings, count } = useCart();

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);

  const [form, setForm] = React.useState<Form>(emptyForm);
  const [errors, setErrors] = React.useState<Partial<Record<keyof Form, string>>>({});
  const [savedAddressId, setSavedAddressId] = React.useState<string>("");

  // ── Reference data ───────────────────────────────────────────────────────
  const states = useQuery({
    queryKey: ["geo", "states"],
    queryFn: () => geo.states(),
    staleTime: 60 * 60_000,
  });
  const countries = useQuery({
    queryKey: ["geo", "countries"],
    queryFn: () => geo.countries(),
    staleTime: 60 * 60_000,
  });

  const addresses = useQuery({
    queryKey: ["account", "addresses", user?.id],
    queryFn: () => account.addresses(user!.id),
    enabled: Boolean(isAuthenticated && user?.id),
  });

  // Memoised so the `??` fallbacks don't produce a new array every render and
  // retrigger the memos and effects below.
  const stateList = React.useMemo(() => states.data ?? [], [states.data]);
  const countryList = React.useMemo(() => countries.data ?? [], [countries.data]);
  const areas = React.useMemo(() => lagosAreas(stateList), [stateList]);
  const otherStates = React.useMemo(() => nonLagosStates(stateList), [stateList]);

  // Default to Nigeria once countries land.
  React.useEffect(() => {
    if (!form.country_id && countryList.length > 0) {
      const nigeria = countryList.find((c) => c.country_name.toLowerCase() === "nigeria");
      if (nigeria) setForm((f) => ({ ...f, country_id: String(nigeria.id) }));
    }
  }, [countryList, form.country_id]);

  // Prefill contact details from the signed-in profile.
  React.useEffect(() => {
    if (!user) return;
    setForm((f) => ({
      ...f,
      full_name:
        f.full_name || [user.first_name, user.last_name].filter(Boolean).join(" ") || user.name || "",
      email: f.email || user.email || "",
      phone_no: f.phone_no || user.phone || "",
    }));
  }, [user]);

  // Pick the default saved address, if there is one.
  React.useEffect(() => {
    const list = addresses.data;
    if (!list || list.length === 0 || savedAddressId) return;
    const preferred = list.find((a) => a.is_default) ?? list[0];
    setSavedAddressId(String(preferred.id));
  }, [addresses.data, savedAddressId]);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  /** The state id delivery is priced against. */
  const resolvedStateId =
    form.state_choice === LAGOS
      ? (areas.find((a) => a.area === form.lagos_area)?.stateId ?? "")
      : form.state_choice;

  const resolvedState = resolvedStateId ? findState(stateList, resolvedStateId) : undefined;
  const resolvedCountry = form.country_id ? findCountry(countryList, form.country_id) : undefined;

  const usingSavedAddress = isAuthenticated && Boolean(savedAddressId);

  // ── Delivery quote ───────────────────────────────────────────────────────
  //
  // The endpoint validates the whole address, so a quote needs the name and
  // phone as well as the destination — not just the state.
  const quotableGuest =
    Boolean(resolvedStateId) &&
    form.full_name.trim().length >= 3 &&
    form.phone_no.trim().length >= 7;

  const canQuote = usingSavedAddress || quotableGuest;

  // Debounced so typing a name does not fire a request per keystroke.
  const quoteKey = useDebounce(
    JSON.stringify({
      resolvedStateId,
      area: form.lagos_area,
      name: form.full_name.trim(),
      phone: form.phone_no.trim(),
      savedAddressId,
      usingSavedAddress,
      lines: items.length,
    }),
    500,
  );

  const quote = useQuery({
    queryKey: ["delivery-quote", quoteKey],
    queryFn: async () => {
      // The saved address goes to the signed-in endpoint, which needs a numeric
      // `id`; a typed address is paid through the guest flow, so it is quoted
      // on the public endpoint, which needs a string `id` — and the delivery
      // token must come from the same flow that will spend it.
      const saved = usingSavedAddress
        ? (addresses.data?.find((a) => String(a.id) === savedAddressId) as unknown as
            | Record<string, unknown>
            | undefined)
        : undefined;
      const address = usingSavedAddress
        ? saved && { ...saved, id: Number(saved.id) }
        : {
            // `id`, `full_name`, `phone_no` and `is_guest` are all required
            // by the validator, even though only the destination is priced.
            id: `guest_${Date.now()}`,
            full_name: form.full_name.trim(),
            phone_no: form.phone_no.replace(/\s/g, ""),
            is_guest: true,
            country_code: "+234",
            country_id: Number(form.country_id) || 0,
            state_id: Number(resolvedStateId) || 0,
            country: resolvedCountry?.country_name ?? "Nigeria",
            state: resolvedState?.name ?? "",
            city: form.state_choice === LAGOS ? form.lagos_area : (resolvedState?.name ?? ""),
            full_address: form.full_address.trim(),
            address_type: form.address_type,
          };

      if (!address) return null;
      return commerce.quoteDelivery(items, address, { authenticated: usingSavedAddress });
    },
    enabled: mounted && items.length > 0 && canQuote,
    retry: false,
  });

  const quoteReady = quote.isSuccess;
  const deliveryCharge = quote.data?.totalCharge ?? 0;
  const discount = quote.data?.discount ?? 0;
  const deliveryToken = quote.data?.token ?? "";
  const total = Math.max(0, subtotal + deliveryCharge - discount);

  // ── Validation ───────────────────────────────────────────────────────────
  function validate(): boolean {
    if (usingSavedAddress) return true;

    const next: Partial<Record<keyof Form, string>> = {};
    if (form.full_name.trim().length < 3) next.full_name = "Enter the recipient's full name";
    if (!/^\S+@\S+\.\S+$/.test(form.email)) next.email = "Enter a valid email address";
    if (!/^(\+?234|0)[\d\s-]{9,}$/.test(form.phone_no.trim()))
      next.phone_no = "Enter a valid Nigerian phone number";
    if (!form.country_id) next.country_id = "Choose a country";
    if (!form.state_choice) next.state_choice = "Choose a state";
    if (form.state_choice === LAGOS && !form.lagos_area)
      next.lagos_area = "Choose your area in Lagos";
    if (form.full_address.trim().length < 8) next.full_address = "Enter the full street address";

    setErrors(next);
    if (Object.keys(next).length > 0) {
      toast.error("Check your delivery details");
      return false;
    }
    return true;
  }

  // ── Pay ──────────────────────────────────────────────────────────────────
  const pay = useMutation({
    mutationFn: async () => {
      const callbackUrl = `${window.location.origin}/checkout/callback`;

      if (usingSavedAddress) {
        return commerce.checkoutAuthenticated({
          items,
          addressId: savedAddressId,
          deliveryToken,
          callbackUrl,
        });
      }

      const nameParts = form.full_name.trim().split(/\s+/);
      const guest = {
        email: form.email.trim(),
        first_name: nameParts[0] ?? "",
        last_name: nameParts.slice(1).join(" ") || (nameParts[0] ?? ""),
        phone: form.phone_no.replace(/\s/g, ""),
        country_code: "+234",
      };

      const address: DeliveryAddress = {
        id: `guest_${Date.now()}`,
        full_name: form.full_name.trim(),
        phone_no: form.phone_no.replace(/\s/g, ""),
        country_code: "+234",
        full_address: form.full_address.trim(),
        city: form.state_choice === LAGOS ? form.lagos_area : (resolvedState?.name ?? ""),
        state: resolvedState?.name ?? "",
        state_id: Number(resolvedStateId) || 0,
        country: resolvedCountry?.country_name ?? "Nigeria",
        country_id: Number(form.country_id) || 0,
        landmark: form.landmark.trim(),
        address_type: form.address_type,
      };

      // Verification after the redirect needs the email again.
      saveGuestSession({ guest, address, total });

      return commerce.checkoutGuest({
        guest,
        address,
        items,
        subtotal,
        deliveryCharge,
        discount,
        total,
        deliveryToken,
        callbackUrl,
      });
    },
    onSuccess: ({ url }) => {
      // The cart is cleared only after the payment verifies, so a cancelled
      // payment leaves the basket intact.
      window.location.href = url;
    },
    onError: (error) => {
      toast.error("Could not start payment", {
        description: error instanceof Error ? error.message : "Please try again.",
      });
    },
  });

  if (!mounted || !hydrated) return <Skeleton className="h-96 w-full rounded-lg" />;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Nothing to check out"
        description="Your cart is empty. Add a few items and come back."
        action={
          <Button asChild size="lg">
            <Link href="/">Browse products</Link>
          </Button>
        }
      />
    );
  }

  // Paying needs a delivery token from a successful quote, so the button
  // stays disabled until one comes back.
  const canPay = canQuote && quoteReady && !quote.isFetching && !pay.isPending;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (validate()) pay.mutate();
      }}
      className="grid gap-5 lg:grid-cols-[1fr_360px]"
    >
      <div className="space-y-4">
        {!isAuthenticated && (
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-fg-secondary">
                Checking out as a guest. Sign in to use a saved address and see all your orders.
              </p>
              <Button asChild variant="outline" size="sm">
                <Link href={`/login?next=${encodeURIComponent("/checkout")}`}>Sign in</Link>
              </Button>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-bold text-fg">1. Delivery details</h2>

            {isAuthenticated && (addresses.data?.length ?? 0) > 0 && (
              <div className="space-y-2">
                <ul className="space-y-2">
                  {addresses.data?.map((address) => (
                    <li key={String(address.id)}>
                      <label
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                          savedAddressId === String(address.id)
                            ? "border-brand-500 bg-brand-50/60"
                            : "border-line hover:border-line-strong",
                        )}
                      >
                        <input
                          type="radio"
                          name="saved-address"
                          checked={savedAddressId === String(address.id)}
                          onChange={() => setSavedAddressId(String(address.id))}
                          className="mt-1 size-4 accent-(--color-brand-500)"
                        />
                        <span className="min-w-0 text-sm">
                          <span className="block font-semibold text-fg">{address.name}</span>
                          <span className="block text-fg-muted">
                            {[address.address, address.city, address.state]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                          <span className="block text-fg-muted">{address.phone}</span>
                        </span>
                      </label>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => setSavedAddressId("")}
                  className="text-sm font-medium text-brand-600 hover:underline"
                >
                  Deliver somewhere else
                </button>
              </div>
            )}

            {!usingSavedAddress && (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" required error={errors.full_name} htmlFor="full_name">
                    <Input
                      id="full_name"
                      value={form.full_name}
                      onChange={(e) => set("full_name", e.target.value)}
                      invalid={Boolean(errors.full_name)}
                      autoComplete="name"
                    />
                  </Field>
                  <Field label="Phone number" required error={errors.phone_no} htmlFor="phone_no">
                    <Input
                      id="phone_no"
                      type="tel"
                      placeholder="0801 234 5678"
                      value={form.phone_no}
                      onChange={(e) => set("phone_no", e.target.value)}
                      invalid={Boolean(errors.phone_no)}
                      autoComplete="tel"
                    />
                  </Field>
                </div>

                <Field
                  label="Email address"
                  required
                  error={errors.email}
                  htmlFor="email"
                  hint="Your receipt and tracking link are sent here."
                >
                  <Input
                    id="email"
                    type="email"
                    value={form.email}
                    onChange={(e) => set("email", e.target.value)}
                    invalid={Boolean(errors.email)}
                    autoComplete="email"
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Country" required error={errors.country_id} htmlFor="country">
                    <Select
                      id="country"
                      value={form.country_id}
                      onChange={(e) => set("country_id", e.target.value)}
                      disabled={countries.isPending}
                    >
                      <option value="">Select a country</option>
                      {countryList.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.country_name}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  <Field label="State" required error={errors.state_choice} htmlFor="state">
                    <Select
                      id="state"
                      value={form.state_choice}
                      onChange={(e) => {
                        set("state_choice", e.target.value);
                        set("lagos_area", "");
                      }}
                      disabled={states.isPending}
                    >
                      <option value="">
                        {states.isPending ? "Loading states…" : "Select a state"}
                      </option>
                      {areas.length > 0 && <option value={LAGOS}>Lagos</option>}
                      {otherStates.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                {form.state_choice === LAGOS && (
                  <Field
                    label="Area in Lagos"
                    required
                    error={errors.lagos_area}
                    htmlFor="lagos_area"
                    hint="Delivery in Lagos is priced by area."
                  >
                    <Select
                      id="lagos_area"
                      value={form.lagos_area}
                      onChange={(e) => set("lagos_area", e.target.value)}
                    >
                      <option value="">Select your area</option>
                      {areas.map((a) => (
                        <option key={`${a.stateId}-${a.area}`} value={a.area}>
                          {a.area}
                        </option>
                      ))}
                    </Select>
                  </Field>
                )}

                <Field
                  label="Street address"
                  required
                  error={errors.full_address}
                  htmlFor="full_address"
                >
                  <Textarea
                    id="full_address"
                    rows={2}
                    placeholder="House number, street name"
                    value={form.full_address}
                    onChange={(e) => set("full_address", e.target.value)}
                    invalid={Boolean(errors.full_address)}
                    autoComplete="street-address"
                  />
                </Field>

                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Landmark" htmlFor="landmark" hint="Optional — helps the rider.">
                    <Input
                      id="landmark"
                      value={form.landmark}
                      onChange={(e) => set("landmark", e.target.value)}
                    />
                  </Field>
                  <Field label="Address type" htmlFor="address_type">
                    <Select
                      id="address_type"
                      value={form.address_type}
                      onChange={(e) => set("address_type", e.target.value)}
                    >
                      {ADDRESS_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3">
            <h2 className="text-base font-bold text-fg">2. Payment</h2>
            <div className="flex items-start gap-3 rounded-lg border border-brand-500 bg-brand-50/60 p-4">
              <CreditCard className="mt-0.5 size-5 shrink-0 text-brand-600" />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-fg">Pay securely with Paystack</p>
                <p className="text-xs text-fg-muted">
                  Card, bank transfer or USSD. You will be taken to Paystack to pay and
                  returned here automatically.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <h2 className="mb-3 text-base font-bold text-fg">3. Review your items</h2>
            <div className="space-y-4">
              {groups.map((group) => (
                <div key={String(group.storeId)}>
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    {group.storeName}
                  </p>
                  <ul className="space-y-3">
                    {group.items.map((item) => (
                      <li key={item.key} className="flex items-center gap-3">
                        <span className="relative size-12 shrink-0 overflow-hidden rounded-md border border-line bg-white">
                          <Image
                            src={imageSrc(item.image)}
                            alt=""
                            fill
                            sizes="48px"
                            className="object-contain p-1"
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="line-clamp-1 block text-sm text-fg">{item.title}</span>
                          <span className="block text-xs text-fg-muted">
                            Qty {item.quantity} × {formatPrice(item.price)}
                          </span>
                        </span>
                        <span className="text-sm font-semibold text-fg">
                          {formatPrice(item.price * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <aside className="lg:sticky lg:top-36 lg:self-start">
        <Card>
          <CardContent className="space-y-4">
            <h2 className="text-base font-bold text-fg">Order total</h2>

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-fg-muted">
                  Subtotal ({count} item{count === 1 ? "" : "s"})
                </dt>
                <dd className="font-medium text-fg">{formatPrice(subtotal)}</dd>
              </div>
              {savings > 0 && (
                <div className="flex justify-between">
                  <dt className="text-fg-muted">You save</dt>
                  <dd className="font-medium text-(--color-success)">−{formatPrice(savings)}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-fg-muted">Delivery</dt>
                <dd className="font-medium text-fg">
                  {quote.isFetching
                    ? "Calculating…"
                    : !canQuote
                      ? "Enter your address"
                      : quote.isError
                        ? // Showing "Free" for a failed quote would be a
                          // made-up number on the amount the buyer pays.
                          <span className="text-(--color-danger)">Unavailable</span>
                        : deliveryCharge === 0
                          ? "Free"
                          : formatPrice(deliveryCharge)}
                </dd>
              </div>
              {discount > 0 && (
                <div className="flex justify-between">
                  <dt className="text-fg-muted">Delivery discount</dt>
                  <dd className="font-medium text-(--color-success)">−{formatPrice(discount)}</dd>
                </div>
              )}
            </dl>

            {quote.isError && (
              <p className="rounded-md bg-(--color-danger-soft) px-3 py-2 text-xs text-(--color-danger)">
                We could not price delivery to this address.{" "}
                {quote.error instanceof Error ? quote.error.message : ""} Check the details
                above, or contact support.
              </p>
            )}

            <hr className="border-line" />

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-fg">Total</span>
              <span className="text-xl font-bold text-fg">{formatPrice(total)}</span>
            </div>

            <Button type="submit" size="lg" block loading={pay.isPending} disabled={!canPay}>
              <Lock className="size-4" />
              Pay {formatPrice(total)}
            </Button>

            <p className="text-center text-2xs text-fg-muted">
              By paying you agree to our{" "}
              <Link href="/terms" className="underline hover:text-brand-600">
                terms
              </Link>{" "}
              and{" "}
              <Link href="/privacy" className="underline hover:text-brand-600">
                privacy policy
              </Link>
              .
            </p>
          </CardContent>
        </Card>
      </aside>
    </form>
  );
}

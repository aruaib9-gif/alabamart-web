"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeader } from "@/components/console/console-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input, Select, Textarea } from "@/components/ui/input";
import { catalog, seller, type ProductDraft } from "@/lib/api";

interface FormState {
  title: string;
  description: string;
  specifications: string;
  brand: string;
  sku: string;
  bar_code: string;
  category: string;
  subCategory: string;
  price: string;
  retail_rate: string;
  unit: string;
  product_weight: string;
  image: string;
  status: boolean;
}

const empty: FormState = {
  title: "",
  description: "",
  specifications: "",
  brand: "",
  sku: "",
  bar_code: "",
  category: "",
  subCategory: "",
  price: "",
  retail_rate: "",
  unit: "",
  product_weight: "",
  image: "",
  status: true,
};

export function ProductForm({ productId }: { productId?: string }) {
  const router = useRouter();
  const [form, setForm] = React.useState<FormState>(empty);
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormState, string>>>({});

  const categories = useQuery({
    queryKey: ["categories", "tree"],
    queryFn: () => catalog.categoryTree(),
    staleTime: 10 * 60_000,
  });

  // Sub-categories belong to the selected department, so the second select
  // is driven by the first rather than asking the seller to type an id.
  const subCategories =
    categories.data?.find((c) => c.id === form.category)?.sub_categories ?? [];

  const existing = useQuery({
    queryKey: ["seller", "product", productId],
    queryFn: () => seller.product(productId!),
    enabled: Boolean(productId),
  });

  // Populate the form once an existing product arrives.
  React.useEffect(() => {
    const p = existing.data;
    if (!p) return;
    setForm({
      title: p.title || p.name || "",
      description: p.description ?? "",
      specifications: "",
      brand: "",
      sku: "",
      bar_code: "",
      category: String(p.category ?? ""),
      subCategory: String(p.subCategory ?? ""),
      price: String(p.price ?? ""),
      retail_rate: String(p.retail_rate ?? ""),
      unit: String(p.unit ?? ""),
      product_weight: "",
      image: p.image ?? "",
      status: p.status !== false,
    });
  }, [existing.data]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  function validate(): boolean {
    const next: Partial<Record<keyof FormState, string>> = {};
    if (form.title.trim().length < 4) next.title = "Give the product a clear name";
    if (form.description.trim().length < 20)
      next.description = "Write at least a couple of sentences — buyers rely on this";
    if (!form.category) next.category = "Choose a category";
    if (form.category && subCategories.length > 0 && !form.subCategory) {
      next.subCategory = "Choose a sub-category";
    }
    if (!form.price || Number(form.price) <= 0) next.price = "Enter a selling price";
    if (form.retail_rate && Number(form.retail_rate) < Number(form.price))
      next.retail_rate = "The list price cannot be below the selling price";
    if (!form.unit || Number(form.unit) < 0) next.unit = "Enter the quantity in stock";
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  const save = useMutation({
    mutationFn: () => {
      const draft: ProductDraft = {
        name: form.title.trim(),
        title: form.title.trim(),
        description: form.description.trim(),
        specifications: form.specifications.trim() || undefined,
        brand: form.brand.trim() || undefined,
        sku: form.sku.trim() || undefined,
        bar_code: form.bar_code.trim() || undefined,
        category: Number(form.category),
        subCategory: Number(form.subCategory) || Number(form.category),
        price: Number(form.price),
        retail_rate: Number(form.retail_rate || form.price),
        unit: Number(form.unit),
        product_weight: form.product_weight ? Number(form.product_weight) : undefined,
        image: form.image.trim() || undefined,
        status: form.status,
      };
      return productId ? seller.updateProduct(productId, draft) : seller.createProduct(draft);
    },
    onSuccess: () => {
      toast.success(productId ? "Product updated" : "Product created");
      router.push("/seller/products");
    },
    onError: (e) =>
      toast.error("Could not save the product", {
        description: e instanceof Error ? e.message : undefined,
      }),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (validate()) save.mutate();
      }}
    >
      <PageHeader
        title={productId ? "Edit product" : "Add a product"}
        description="Everything buyers see about this listing."
        action={
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Cancel
            </Button>
            <Button type="submit" loading={save.isPending}>
              {productId ? "Save changes" : "Publish product"}
            </Button>
          </div>
        }
      />

      <div className="grid gap-5 xl:grid-cols-[2fr_1fr]">
        <div className="space-y-5">
          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Basics</h2>

              <Field label="Product name" required error={errors.title} htmlFor="title">
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => set("title", e.target.value)}
                  invalid={Boolean(errors.title)}
                  placeholder="e.g. Samsung Galaxy S25 Ultra 256GB"
                />
              </Field>

              <Field
                label="Description"
                required
                error={errors.description}
                htmlFor="description"
                hint="What it is, what is in the box, and anything a buyer should know."
              >
                <Textarea
                  id="description"
                  rows={6}
                  value={form.description}
                  onChange={(e) => set("description", e.target.value)}
                  invalid={Boolean(errors.description)}
                />
              </Field>

              <Field label="Specifications" htmlFor="specifications">
                <Textarea
                  id="specifications"
                  rows={4}
                  value={form.specifications}
                  onChange={(e) => set("specifications", e.target.value)}
                  placeholder="Screen size, RAM, warranty, dimensions…"
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Pricing & stock</h2>

              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Selling price (₦)" required error={errors.price} htmlFor="price">
                  <Input
                    id="price"
                    type="number"
                    min={0}
                    value={form.price}
                    onChange={(e) => set("price", e.target.value)}
                    invalid={Boolean(errors.price)}
                  />
                </Field>
                <Field
                  label="List price (₦)"
                  error={errors.retail_rate}
                  htmlFor="retail_rate"
                  hint="Shown struck through."
                >
                  <Input
                    id="retail_rate"
                    type="number"
                    min={0}
                    value={form.retail_rate}
                    onChange={(e) => set("retail_rate", e.target.value)}
                    invalid={Boolean(errors.retail_rate)}
                  />
                </Field>
                <Field label="Quantity in stock" required error={errors.unit} htmlFor="unit">
                  <Input
                    id="unit"
                    type="number"
                    min={0}
                    value={form.unit}
                    onChange={(e) => set("unit", e.target.value)}
                    invalid={Boolean(errors.unit)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Identifiers</h2>
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label="Brand" htmlFor="brand">
                  <Input
                    id="brand"
                    value={form.brand}
                    onChange={(e) => set("brand", e.target.value)}
                  />
                </Field>
                <Field label="SKU" htmlFor="sku">
                  <Input id="sku" value={form.sku} onChange={(e) => set("sku", e.target.value)} />
                </Field>
                <Field label="Barcode" htmlFor="bar_code">
                  <Input
                    id="bar_code"
                    value={form.bar_code}
                    onChange={(e) => set("bar_code", e.target.value)}
                  />
                </Field>
              </div>
            </CardContent>
          </Card>
        </div>

        <aside className="space-y-5">
          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Organisation</h2>

              <Field label="Category" required error={errors.category} htmlFor="category">
                <Select
                  id="category"
                  value={form.category}
                  onChange={(e) => {
                    set("category", e.target.value);
                    // The old sub-category belongs to another department.
                    set("subCategory", "");
                  }}
                >
                  <option value="">Select a category</option>
                  {(categories.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Sub-category"
                required
                error={errors.subCategory}
                htmlFor="subCategory"
                hint={
                  form.category
                    ? "Buyers browse by sub-category, so pick the closest match."
                    : "Choose a category first."
                }
              >
                <Select
                  id="subCategory"
                  value={form.subCategory}
                  disabled={!form.category || subCategories.length === 0}
                  onChange={(e) => set("subCategory", e.target.value)}
                >
                  <option value="">
                    {subCategories.length === 0 ? "No sub-categories" : "Select a sub-category"}
                  </option>
                  {subCategories.map((sub) => (
                    <option key={sub._id} value={sub._id}>
                      {sub.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Weight (kg)" htmlFor="weight" hint="Used to calculate delivery.">
                <Input
                  id="weight"
                  type="number"
                  step="0.01"
                  min={0}
                  value={form.product_weight}
                  onChange={(e) => set("product_weight", e.target.value)}
                />
              </Field>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4">
              <h2 className="text-sm font-bold text-fg">Media</h2>
              <Field
                label="Main image URL"
                htmlFor="image"
                hint="Paste a hosted image URL. A square image on a white background works best."
              >
                <Input
                  id="image"
                  type="url"
                  value={form.image}
                  onChange={(e) => set("image", e.target.value)}
                  placeholder="https://…"
                />
              </Field>
              {form.image && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={form.image}
                  alt="Preview"
                  className="aspect-square w-full rounded-md border border-line bg-white object-contain p-2"
                />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent>
              <h2 className="mb-3 text-sm font-bold text-fg">Visibility</h2>
              <label className="flex cursor-pointer items-start gap-2 text-sm text-fg-secondary">
                <input
                  type="checkbox"
                  checked={form.status}
                  onChange={(e) => set("status", e.target.checked)}
                  className="mt-0.5 size-4 rounded border-line-strong accent-(--color-brand-500)"
                />
                <span>
                  <span className="block font-medium text-fg">Publish immediately</span>
                  <span className="block text-xs text-fg-muted">
                    Uncheck to save it as hidden and publish later.
                  </span>
                </span>
              </label>
            </CardContent>
          </Card>
        </aside>
      </div>
    </form>
  );
}

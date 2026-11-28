import type { Metadata } from "next";
import { ProductForm } from "@/components/console/seller/product-form";

export const metadata: Metadata = {
  title: "Add a product",
  robots: { index: false, follow: false },
};

export default function NewProductPage() {
  return <ProductForm />;
}

import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Create an account",
  description: "Join Alaba Marketplace to track orders, save addresses and shop faster.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}

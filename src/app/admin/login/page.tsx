import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LoginForm } from "@/components/admin/login-form";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Admin sign in",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage() {
  // Already signed in? Go straight to the orders.
  const admin = await requireAdmin();
  if (admin) redirect("/admin");

  return <LoginForm />;
}

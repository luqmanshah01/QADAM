import type { Metadata } from "next";

import { ResetPasswordForm } from "@/components/account/reset-password-form";

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false, follow: false },
};

export default async function ResetPasswordPage(props: PageProps<"/account/reset/[token]">) {
  const { token } = await props.params;
  return <ResetPasswordForm token={token} />;
}

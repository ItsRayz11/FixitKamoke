import type { Metadata } from "next";
import Link from "next/link";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary } from "@/components/account/auth-fields";
import { AuthShell } from "@/components/account/auth-shell";
import { PasswordInput } from "@/components/account/password-input";
import { resetAction } from "../actions";

export const dynamic = "force-dynamic";
// The reset token is in the URL, so never let this page leak it through the Referer header.
export const metadata: Metadata = { title: "Choose a new password", referrer: "no-referrer" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const sp = await searchParams;
  if (!sp.token) {
    return (
      <AuthShell mode="reset" title="This link is incomplete" intro="Open the link from the email again, or ask for a new one.">
        <Link href="/account/forgot" className="btn btn-primary min-h-12 w-full font-semibold">Request a new reset link</Link>
      </AuthShell>
    );
  }
  return (
    <AuthShell mode="reset" title="Choose a new password">
      <Msg error={sp.error} />
      <KeepForm action={resetAction} className="space-y-5">
        <input type="hidden" name="token" value={sp.token} />
        <F id="password" label="New password"><PasswordInput id="password" name="password" autoComplete="new-password" rules /></F>
        <F id="confirm" label="Confirm new password"><PasswordInput id="confirm" name="confirm" autoComplete="new-password" /></F>
        <Primary wide>Change password</Primary>
      </KeepForm>
    </AuthShell>
  );
}

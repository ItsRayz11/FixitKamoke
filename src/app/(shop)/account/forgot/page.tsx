import type { Metadata } from "next";
import Link from "next/link";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary, accField } from "@/components/account/auth-fields";
import { AuthShell } from "@/components/account/auth-shell";
import { forgotAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Reset your password" };

export default async function ForgotPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthShell
      mode="forgot"
      title="Reset your password"
      intro="Enter your account email and we will send you a link."
      footer={<p><Link href="/account/login" className="font-medium text-accent underline underline-offset-4">Back to sign in</Link></p>}
    >
      <Msg ok={sp.ok} error={sp.error} />
      <KeepForm action={forgotAction} className="space-y-5">
        <F id="email" label="Email"><input id="email" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} className={accField} /></F>
        <Primary wide>Send reset link</Primary>
      </KeepForm>
    </AuthShell>
  );
}

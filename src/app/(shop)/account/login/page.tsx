import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/session";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary, accField } from "@/components/account/auth-fields";
import { AuthShell } from "@/components/account/auth-shell";
import { PasswordInput } from "@/components/account/password-input";
import { loginAction, safeNext } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; ok?: string; error?: string }> }) {
  const sp = await searchParams;
  if (await getCustomer()) redirect(await safeNext(sp.next));
  return (
    <AuthShell
      mode="signin"
      title="Sign in"
      intro="An account is optional. You can always check out as a guest."
      footer={<p><Link href="/account/forgot" className="font-medium text-accent underline underline-offset-4">Forgot your password?</Link></p>}
    >
      <Msg ok={sp.ok} error={sp.error} />
      <KeepForm action={loginAction} className="space-y-5">
        <input type="hidden" name="next" value={sp.next ?? ""} />
        <F id="email" label="Email"><input id="email" name="email" type="email" required autoComplete="username" inputMode="email" autoCapitalize="none" spellCheck={false} className={accField} /></F>
        <F id="password" label="Password"><PasswordInput id="password" name="password" autoComplete="current-password" /></F>
        <Primary wide>Sign in</Primary>
      </KeepForm>
    </AuthShell>
  );
}

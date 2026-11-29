import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCustomer } from "@/lib/auth/session";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary, accField } from "@/components/account/auth-fields";
import { AuthShell } from "@/components/account/auth-shell";
import { PasswordInput } from "@/components/account/password-input";
import { registerAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Create an account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getCustomer()) redirect("/account");
  const sp = await searchParams;
  return (
    <AuthShell mode="register" title="Create an account" intro="See your orders, save addresses and keep a wishlist. Guests can still order.">
      <Msg error={sp.error} />
      <KeepForm action={registerAction} className="space-y-5">
        <F id="name" label="Full name"><input id="name" name="name" required autoComplete="name" className={accField} /></F>
        <F id="email" label="Email"><input id="email" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} className={accField} /></F>
        <F id="phone" label="Mobile number (optional)"><input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="03xx xxxxxxx" className={accField} /></F>
        <F id="password" label="Password"><PasswordInput id="password" name="password" autoComplete="new-password" rules /></F>
        <Primary wide>Create account</Primary>
      </KeepForm>
    </AuthShell>
  );
}

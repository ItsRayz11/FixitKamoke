import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth/session";
import { AccountNav } from "@/components/account/account-nav";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary, accField } from "@/components/account/auth-fields";
import { PasswordInput } from "@/components/account/password-input";
import { changePasswordAction, deleteAccountAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account security" };

export default async function SecurityPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireCustomer();
  const sp = await searchParams;
  return (
    <>
      <AccountNav name={me.name} current="/account/security" />
      <h1 className="text-[1.75rem] font-semibold leading-tight">Account security</h1>
      <div className="mt-5"><Msg ok={sp.ok} error={sp.error} /></div>
      <div className="grid gap-6 md:grid-cols-2">
        <KeepForm action={changePasswordAction} className="h-fit space-y-4 rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-xl">Change password</h2>
          <F id="current" label="Current password"><PasswordInput id="current" name="current" autoComplete="current-password" /></F>
          <F id="password" label="New password"><PasswordInput id="password" name="password" autoComplete="new-password" rules /></F>
          <F id="confirm" label="Confirm new password"><PasswordInput id="confirm" name="confirm" autoComplete="new-password" /></F>
          <Primary wide>Change password</Primary>
        </KeepForm>
        <KeepForm action={deleteAccountAction} className="h-fit space-y-4 rounded-[var(--radius-lg)] border border-red-200 bg-surface p-5 sm:p-6">
          <h2 className="text-xl text-danger">Delete my account</h2>
          <p className="text-[0.9375rem] text-text-2">This removes your account, saved addresses and wishlist. Past orders are kept for our records without a link to your account. It cannot be undone.</p>
          <F id="del-password" label="Your password"><input id="del-password" name="password" type="password" required autoComplete="current-password" className={accField} /></F>
          <F id="del-confirm" label="Type DELETE to confirm"><input id="del-confirm" name="confirm" required autoComplete="off" className={accField} /></F>
          <Primary danger wide>Delete my account</Primary>
        </KeepForm>
      </div>
    </>
  );
}

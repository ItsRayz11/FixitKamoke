import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin, getChallengeCookie } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { challengeUser } from "@/lib/auth/two-factor";
import { TwoFactorForm } from "@/components/admin/two-factor-form";
import { StaffShell } from "@/components/admin/staff-shell";
import { verifyTwoFactorAction } from "../../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verify sign in", robots: { index: false, follow: false } };

export default async function VerifyPage() {
  if (await getAdmin()) redirect("/admin");
  const token = await getChallengeCookie();
  // No live challenge means the password step has not been done (or took too long): start again.
  if (!token || !(await challengeUser(await getDb(), token))) redirect("/admin/login");
  return (
    <StaffShell
      title="Check it's you"
      intro="Open your authenticator app and type the 6-digit code for Fixit."
      footer={<p><Link href="/admin/login" className="font-medium text-accent underline underline-offset-4">Back to password</Link></p>}
    >
      <TwoFactorForm action={verifyTwoFactorAction} />
    </StaffShell>
  );
}

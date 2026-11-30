import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { AuthForm } from "@/components/admin/auth-form";
import { StaffShell } from "@/components/admin/staff-shell";
import { loginAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Staff sign in", robots: { index: false, follow: false } };

const NOTICE: Record<string, string> = {
  locked: "Too many wrong codes, so that sign-in was cancelled. Enter your password to start again.",
  expired: "That sign-in took too long and has expired. Enter your password to start again.",
};

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  const notice = NOTICE[(await searchParams).notice ?? ""];
  if (await getAdmin()) redirect("/admin");
  const none = ((await (await getDb()).query<{ n: number }>("select count(*)::int as n from admin_users"))[0]?.n ?? 0) === 0;
  return (
    <StaffShell
      title="Staff sign in"
      intro="Authorised Fixit staff only."
      footer={none ? <p>No owner account yet. <Link href="/admin/setup" className="font-medium text-accent underline underline-offset-4">Run first-time setup</Link></p> : undefined}
    >
      {notice && <p role="alert" className="auth-note mt-5 rounded-[var(--radius-sm)] border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-warn">{notice}</p>}
      <AuthForm action={loginAction} mode="login" />
    </StaffShell>
  );
}

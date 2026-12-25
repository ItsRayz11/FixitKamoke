import { requireAdmin } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { KeepForm } from "@/components/admin/keep-form";
import { Banner, Field, fmtDate, inputCls, Submit, td, th } from "@/components/admin/ui";
import { createStaffAction, setStaffActiveAction } from "../settings-actions";
import { resetStaffTwoFactorAction } from "../security/actions";
import { setFinancePermsAction } from "../finance/actions";
import { FINANCE_PERMS, PERM_LABEL } from "@/lib/finance/perms-core";

export const dynamic = "force-dynamic";

export default async function UsersAdmin({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireAdmin("owner");
  const sp = await searchParams;
  const rows = await (await getDb()).query<{ id: string; email: string; role: string; display_name: string | null; active: boolean; created_at: string; two_factor: boolean; finance_perms: string[] }>(
    "select id, email, role, display_name, active, created_at, (totp_enabled_at is not null) as two_factor, finance_perms from admin_users order by created_at");
  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="text-[1.75rem] font-semibold sm:text-[2rem]">Staff accounts</h1>
        <details className="text-sm text-muted"><summary>What can each role do?</summary>
          <p>Staff handle orders and repairs. Managers also edit products, stock, coupons, delivery and posts. Owners manage staff, settings and the audit log.</p>
        </details>
        <div className="mt-4"><Banner ok={sp.ok} error={sp.error} /></div>
        <div className="overflow-x-auto border border-line bg-surface">
          <table className="rtable w-full">
            <thead className="border-b border-line"><tr><th className={th}>Name</th><th className={th}>Email</th><th className={th}>Role</th><th className={th}>Two-step</th><th className={th}>Created</th><th className={th}><span className="sr-only">Actions</span></th></tr></thead>
            <tbody className="divide-y divide-line">
              {rows.map((u) => (
                <tr key={u.id}>
                  <td data-label="Name" className={td}>{u.display_name ?? "—"}</td><td data-label="Email" className={td}>{u.email}</td><td data-label="Role" className={td}>{u.role}{!u.active && " (disabled)"}</td><td data-label="Two-step" className={td}>{u.two_factor ? "On" : "Off"}</td><td data-label="Created" className={td}>{fmtDate(u.created_at)}</td>
                  <td data-label="Actions" className={td}>
                    {u.two_factor && u.id !== me.id && (
                      <form action={resetStaffTwoFactorAction}><input type="hidden" name="id" value={u.id} />
                        <button className="min-h-11 text-sm font-semibold underline" aria-label={`Reset two-step sign-in for ${u.email}`}>Reset two-step</button></form>
                    )}
                    {u.role !== "owner" && u.id !== me.id && (
                      <form action={setStaffActiveAction}><input type="hidden" name="id" value={u.id} /><input type="hidden" name="active" value={u.active ? "0" : "1"} />
                        <button className="min-h-11 text-sm font-semibold underline">{u.active ? "Disable" : "Enable"}</button></form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section aria-labelledby="fin-perms" className="mt-6 border border-line bg-surface p-4">
          <h2 id="fin-perms" className="font-bold">Finance access</h2>
          <p className="mt-1 text-sm text-muted">Staff start with counter access. Grant financial permissions individually.</p>
          <div className="mt-3 space-y-4">
            {rows.filter((u) => u.role !== "owner").map((u) => (
              <form key={u.id} action={setFinancePermsAction} className="rounded border border-line p-3">
                <input type="hidden" name="id" value={u.id} />
                <p className="text-sm font-semibold">{u.display_name ?? u.email} <span className="font-normal text-muted">({u.role})</span></p>
                <div className="mt-2 grid gap-1 sm:grid-cols-2">
                  {FINANCE_PERMS.map((p) => <label key={p} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={`perm_${p}`} defaultChecked={u.finance_perms.includes(p) || (p === "pos" && u.role === "staff")} className="h-5 w-5" /> {PERM_LABEL[p]}</label>)}
                </div>
                <button className="mt-2 min-h-11 rounded-[var(--radius-sm)] bg-ink px-4 text-sm font-semibold text-white">Save access</button>
              </form>
            ))}
          </div>
        </section>
      </div>
      <KeepForm action={createStaffAction} className="h-fit space-y-3 border border-line bg-surface p-4">
        <h2 className="font-bold">Add staff member</h2>
        <Field label="Name" id="u-name"><input id="u-name" name="name" required className={inputCls} /></Field>
        <Field label="Email" id="u-email"><input id="u-email" name="email" type="email" required className={inputCls} /></Field>
        <Field label="Role" id="u-role"><select id="u-role" name="role" className={inputCls}><option value="staff">Staff</option><option value="manager">Manager</option></select></Field>
        <Field label="Temporary password" id="u-pw" hint="10+ characters with letters and numbers."><input id="u-pw" name="password" type="password" required autoComplete="new-password" className={inputCls} /></Field>
        <Submit>Create account</Submit>
      </KeepForm>
    </div>
  );
}

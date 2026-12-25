import { requireAdmin, hasRole } from "@/lib/auth/session";
import { getAttentionCounts } from "@/lib/admin/stats";
import { AdminShell, type NavItem } from "@/components/admin/admin-shell";
import { RowLabels } from "@/components/admin/row-labels";
import { logoutAction } from "../actions";
import { financePermsOf } from "@/lib/finance/perms";
import type { FinancePerm } from "@/lib/finance/perms-core";

const NAV: (NavItem & { min: "staff" | "manager" | "owner"; perm?: FinancePerm })[] = [
  { href: "/admin", label: "Dashboard", group: "Overview", min: "staff" },
  { href: "/admin/analytics", label: "Sales and demand", group: "Overview", min: "manager" },
  { href: "/admin/preview", label: "Phone preview", group: "Overview", min: "staff" },
  { href: "/admin/finance", label: "Financial overview", group: "Finance", min: "staff", perm: "finance_view" },
  { href: "/admin/finance/purchases", label: "Purchases", group: "Finance", min: "staff", perm: "finance_write" },
  { href: "/admin/finance/suppliers", label: "Suppliers", group: "Finance", min: "staff", perm: "finance_write" },
  { href: "/admin/finance/counter", label: "Shop counter", group: "Finance", min: "staff", perm: "pos" },
  { href: "/admin/finance/expenses", label: "Expenses", group: "Finance", min: "staff", perm: "finance_write" },
  { href: "/admin/finance/accounts", label: "Accounts", group: "Finance", min: "staff", perm: "finance_view" },
  { href: "/admin/finance/credit", label: "Credit / Udhaar", group: "Finance", min: "staff", perm: "finance_view" },
  { href: "/admin/finance/reports", label: "Reports", group: "Finance", min: "staff", perm: "finance_view" },
  { href: "/admin/finance/closing", label: "Daily closing", group: "Finance", min: "staff", perm: "finance_close" },
  { href: "/admin/orders", label: "Orders", group: "Sales", min: "staff" },
  { href: "/admin/repairs", label: "Repairs", group: "Sales", min: "staff" },
  { href: "/admin/customers", label: "Customers", group: "Sales", min: "manager" },
  { href: "/admin/messages", label: "Messages", group: "Sales", min: "staff" },
  { href: "/admin/products", label: "Products", group: "Catalogue", min: "manager" },
  { href: "/admin/categories", label: "Categories", group: "Catalogue", min: "manager" },
  { href: "/admin/inventory", label: "Inventory", group: "Catalogue", min: "manager" },
  { href: "/admin/coupons", label: "Discounts", group: "Catalogue", min: "manager" },
  { href: "/admin/policies", label: "Return & warranty", group: "Catalogue", min: "manager" },
  { href: "/admin/reviews", label: "Reviews", group: "Catalogue", min: "manager" },
  { href: "/admin/shipping", label: "Shipping", group: "Operations", min: "manager" },
  { href: "/admin/payments", label: "Payments", group: "Operations", min: "owner" },
  { href: "/admin/email", label: "Email & notifications", group: "Operations", min: "owner" },
  { href: "/admin/blog", label: "Blog", group: "Content", min: "manager" },
  { href: "/admin/subscribers", label: "Email subscribers", group: "Content", min: "manager" },
  { href: "/admin/settings", label: "Store settings", group: "Settings", min: "owner" },
  { href: "/admin/users", label: "Staff & permissions", group: "Settings", min: "owner" },
  { href: "/admin/security", label: "Account security", group: "Settings", min: "staff" },
  { href: "/admin/audit", label: "Activity log", group: "Settings", min: "owner" },
];

export const dynamic = "force-dynamic";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin("staff");
  const counts = await getAttentionCounts();
  const badge: Record<string, number> = { "/admin/orders": counts.orders, "/admin/repairs": counts.repairs, "/admin/messages": counts.messages };
  const perms = await financePermsOf(admin);
  const items: NavItem[] = NAV.filter((n) => hasRole(admin, n.min) && (!n.perm || admin.role === "owner" || perms.includes(n.perm))).map((n) => ({ href: n.href, label: n.label, group: n.group, badge: badge[n.href] }));
  return (
    <AdminShell
      items={items}
      userLabel={`${admin.displayName ?? admin.email} · ${admin.role}`}
      signOut={<form action={logoutAction}><button className="text-sm">Sign out</button></form>}
    >
      <RowLabels />
      {children}
    </AdminShell>
  );
}

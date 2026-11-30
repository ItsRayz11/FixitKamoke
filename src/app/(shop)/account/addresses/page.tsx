import type { Metadata } from "next";
import { requireCustomer } from "@/lib/auth/session";
import { getDb } from "@/lib/db";
import { listAddresses } from "@/lib/customers/customers";
import { AccountNav } from "@/components/account/account-nav";
import { KeepForm } from "@/components/admin/keep-form";
import { F, Msg, Primary, accField } from "@/components/account/auth-fields";
import { deleteAddressAction, saveAddressAction } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Saved addresses" };

export default async function AddressesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const me = await requireCustomer();
  const sp = await searchParams;
  const list = await listAddresses(await getDb(), me.id);
  return (
    <>
      <AccountNav name={me.name} current="/account/addresses" />
      <h1 className="text-[1.75rem] font-semibold leading-tight">Saved addresses</h1>
      <p className="mt-2 text-text-2">Your default address is filled in for you at checkout.</p>
      <div className="mt-5"><Msg ok={sp.ok} error={sp.error} /></div>
      <div className="grid gap-6 md:grid-cols-2">
        <ul className="space-y-3">
          {list.length === 0 && <li className="rounded-[var(--radius-lg)] border border-dashed border-line bg-surface p-6 text-center text-text-2">No saved addresses yet. Add one with the form.</li>}
          {list.map((a) => (
            <li key={a.id} className={`rounded-[var(--radius-lg)] border bg-surface p-4 sm:p-5 ${a.isDefault ? "border-accent" : "border-line"}`}>
              <div className="flex items-start justify-between gap-3">
                <p className="font-semibold">{a.label}</p>
                {a.isDefault && <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-sm font-medium text-accent">Default</span>}
              </div>
              <p className="mt-2 text-[0.9375rem]">{a.recipientName}, <span className="tabular">{a.phone}</span></p>
              <p className="text-[0.9375rem] text-text-2">{a.address}{a.area ? `, ${a.area}` : ""}, {a.city}</p>
              <form action={deleteAddressAction} className="mt-3"><input type="hidden" name="id" value={a.id} /><button className="btn btn-ti !min-h-10 text-danger">Remove</button></form>
            </li>
          ))}
        </ul>
        <KeepForm action={saveAddressAction} className="h-fit space-y-4 rounded-[var(--radius-lg)] border border-line bg-surface p-5 sm:p-6">
          <h2 className="text-xl">Add an address</h2>
          <F id="label" label="Label"><input id="label" name="label" defaultValue="Home" className={accField} /></F>
          <F id="recipientName" label="Recipient name"><input id="recipientName" name="recipientName" required defaultValue={me.name} className={accField} /></F>
          <F id="phone" label="Mobile number"><input id="phone" name="phone" type="tel" required defaultValue={me.phone ?? ""} className={accField} /></F>
          <F id="city" label="City"><input id="city" name="city" required className={accField} /></F>
          <F id="area" label="Area (optional)"><input id="area" name="area" className={accField} /></F>
          <F id="address" label="Complete address"><textarea id="address" name="address" required rows={3} className={`${accField} h-auto py-2`} /></F>
          <label className="flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" name="isDefault" className="h-5 w-5 accent-[var(--color-accent)]" /> Use as my default address</label>
          <Primary wide>Save address</Primary>
        </KeepForm>
      </div>
    </>
  );
}

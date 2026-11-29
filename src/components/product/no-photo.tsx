import { CategoryIcon } from "@/components/home/category-icon";

/** Shown where a product has no photo yet: the category's line icon on the plain stage, so the card looks finished rather than broken. */
export function NoPhoto({ categoryName, categorySlug, label = "No photo yet", caption }: { categoryName?: string | null; categorySlug?: string | null; label?: string; caption?: string }) {
  return (
    <div role="img" aria-label={label} className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
      <CategoryIcon name={categoryName ?? ""} slug={categorySlug ?? ""} size={56} className="text-[#b4b9b0]" />
      {caption && <span aria-hidden="true" className="text-sm text-muted">{caption}</span>}
    </div>
  );
}

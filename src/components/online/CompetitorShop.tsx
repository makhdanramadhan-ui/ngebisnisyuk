"use client";

import { ExternalLink, Plus } from "lucide-react";
import type { SubmitEvent } from "react";
import { tx, useLocale } from "@/lib/client/locale";
import type { OnlineCompetitor } from "@/lib/online/types";
import { isSafeHttpUrl, isShopUrl } from "@/lib/online/urls";

const field =
  "h-10 min-w-0 rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft";
const linkStyle =
  "inline-flex items-center gap-1 rounded text-accent-soft underline underline-offset-2 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft";

export function CompetitorLinks({ item }: { item: OnlineCompetitor }) {
  const { locale } = useLocale();
  const { shopName, platform, link, shopUrl } = item;
  const direct = shopUrl && isShopUrl(shopUrl, platform) ? shopUrl : null;
  const keyword = encodeURIComponent(shopName === "Toko Kompetitor" ? item.name : shopName);
  const search =
    platform === "Shopee"
      ? `https://shopee.co.id/search?keyword=${keyword}`
      : platform === "Tokopedia"
        ? `https://www.tokopedia.com/search?st=shop&q=${keyword}`
        : null;
  const href = direct ?? search;

  return (
    <>
      {shopName}
      {href && (
        <>
          {" "}
          ·{" "}
          <a
            className={linkStyle}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              direct
                ? tx(
                    locale,
                    `Buka toko ${shopName} di ${platform}`,
                    `Open shop ${shopName} on ${platform}`,
                  )
                : tx(
                    locale,
                    `Cari toko ${shopName} di ${platform}`,
                    `Search shop ${shopName} on ${platform}`,
                  )
            }
          >
            {direct ? tx(locale, "Buka toko", "Open shop") : tx(locale, "Cari toko", "Search shop")}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </>
      )}
      {link && isSafeHttpUrl(link) && (
        <>
          {" "}
          ·{" "}
          <a
            className={linkStyle}
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={tx(locale, `Lihat produk ${item.name}`, `View product ${item.name}`)}
          >
            {tx(locale, "Lihat produk", "View product")}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </>
      )}
    </>
  );
}

export function CompetitorForm({
  busy,
  onAdd,
}: {
  busy: boolean;
  onAdd: (item: OnlineCompetitor) => Promise<boolean>;
}) {
  const { locale } = useLocale();

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const platform = text("platform");
    const saved = await onAdd({
      id: `manual-${Date.now()}`,
      name: text("product"),
      shopName: text("shop") || tx(locale, "Toko Kompetitor", "Competitor Shop"),
      platform,
      price: Number(text("price")),
      monthlySold: text("sold") ? Number(text("sold")) : null,
      isManual: true,
    });
    if (saved) form.reset();
  }

  return (
    <form onSubmit={submit} className="mt-4 rounded-2xl border border-line/10 bg-raised/80 p-3.5">
      <fieldset disabled={busy} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
        <input
          className={`${field} sm:col-span-4`}
          name="product"
          required
          maxLength={160}
          pattern=".*\S.*"
          aria-label={tx(locale, "Nama produk kompetitor", "Competitor product name")}
          placeholder={tx(locale, "Nama produk kompetitor", "Competitor product name")}
        />
        <input
          className={`${field} sm:col-span-3`}
          name="shop"
          maxLength={100}
          aria-label={tx(locale, "Nama toko", "Shop name")}
          placeholder={tx(locale, "Nama toko", "Shop name")}
        />
        <input
          className={`${field} sm:col-span-3`}
          name="price"
          type="number"
          required
          min={1}
          aria-label={tx(locale, "Harga (Rp)", "Price (IDR)")}
          placeholder={tx(locale, "Harga (Rp)", "Price (IDR)")}
        />
        <input
          className={`${field} sm:col-span-2`}
          name="sold"
          type="number"
          min={0}
          aria-label={tx(locale, "Terjual per bulan", "Monthly units sold")}
          placeholder={tx(locale, "Terjual/bln", "Sold/mo")}
        />
        <select className={`${field} sm:col-span-9`} name="platform" aria-label="Marketplace">
          <option>Shopee</option>
          <option>Tokopedia</option>
        </select>
        <button
          className="mercury-btn-primary inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium disabled:opacity-60 sm:col-span-3"
          type="submit"
        >
          <Plus className="size-4" aria-hidden="true" />
          {busy ? tx(locale, "Menyimpan…", "Saving…") : tx(locale, "Tambah", "Add")}
        </button>
      </fieldset>
    </form>
  );
}

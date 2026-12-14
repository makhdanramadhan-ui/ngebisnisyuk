"use client";

import { ExternalLink, Plus } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { tx, useLocale } from "@/lib/client/locale";
import { getOnlineExtras, updateOnlineExtras } from "@/lib/client/onlineStorage";
import { isShopUrl, type OnlineCompetitor } from "@/lib/online/types";

const field =
  "h-10 min-w-0 rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft";
const linkStyle =
  "inline-flex items-center gap-1 rounded text-accent-soft underline underline-offset-2 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft";

export function CompetitorLinks({
  item,
  reportId,
  editable,
}: {
  item: OnlineCompetitor;
  reportId: string;
  editable: boolean;
}) {
  const { locale } = useLocale();
  const { shopName, platform, link } = item;
  const inputRef = useRef<HTMLInputElement>(null);
  const key = item.id.startsWith("serp-")
    ? JSON.stringify([platform, shopName, item.name])
    : item.id;
  const [shopUrl, setShopUrl] = useState(
    () => getOnlineExtras(reportId).shopUrls?.[key] ?? item.shopUrl,
  );
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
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
                ? tx(locale, `Buka toko ${shopName} di ${platform}`, `Open shop ${shopName} on ${platform}`)
                : tx(locale, `Cari toko ${shopName} di ${platform}`, `Search shop ${shopName} on ${platform}`)
            }
          >
            {direct ? tx(locale, "Buka toko", "Open shop") : tx(locale, "Cari toko", "Search shop")}
            <ExternalLink className="size-3" aria-hidden="true" />
          </a>
        </>
      )}
      {editable && search && !editing && (
        <>
          {" "}
          ·{" "}
          <button
            type="button"
            className="rounded underline underline-offset-2 hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
            aria-label={
              direct
                ? tx(locale, `Ubah link toko ${shopName}`, `Edit shop link for ${shopName}`)
                : tx(locale, `Tambah link toko ${shopName}`, `Add shop link for ${shopName}`)
            }
            onClick={() => setEditing(true)}
          >
            {direct ? tx(locale, "Ubah link", "Edit link") : tx(locale, "Tambah link", "Add link")}
          </button>
        </>
      )}
      {editing && (
        <span className="mt-2 flex flex-wrap items-center gap-2">
          <input
            type="url"
            className={`${field} flex-1`}
            defaultValue={direct ?? ""}
            ref={inputRef}
            maxLength={2048}
            aria-label={tx(locale, `Link toko ${shopName}`, `Shop link for ${shopName}`)}
            placeholder="https://…"
          />
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-lg bg-accent/15 px-2.5 text-xs font-medium text-accent-soft hover:bg-accent/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
            onClick={() => {
              const input = inputRef.current;
              if (!input) return;
              const value = input.value.trim();
              if (value && !isShopUrl(value, platform)) {
                setError(
                  tx(
                    locale,
                    `Gunakan URL HTTPS toko ${platform}.`,
                    `Use an HTTPS ${platform} shop URL.`,
                  ),
                );
                return;
              }
              const shopUrls = { ...getOnlineExtras(reportId).shopUrls, [key]: value };
              updateOnlineExtras(reportId, { shopUrls });
              if (getOnlineExtras(reportId).shopUrls?.[key] !== value) {
                setError(
                  tx(
                    locale,
                    "Link gagal disimpan di perangkat ini.",
                    "Failed to save link on this device.",
                  ),
                );
                return;
              }
              setShopUrl(value);
              setError("");
              setEditing(false);
            }}
          >
            {tx(locale, "Simpan", "Save")}
          </button>
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-lg border border-line/12 px-2.5 text-xs text-muted hover:text-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft"
            onClick={() => {
              setError("");
              setEditing(false);
            }}
          >
            {tx(locale, "Batal", "Cancel")}
          </button>
          {error && (
            <span role="alert" className="text-danger">
              {error}
            </span>
          )}
        </span>
      )}
      {link && /^https?:\/\//i.test(link) && URL.canParse(link) && (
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
  const [error, setError] = useState("");

  async function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const shopUrl = text("shopUrl");
    const platform = text("platform");
    if (shopUrl && !isShopUrl(shopUrl, platform)) {
      setError(
        tx(
          locale,
          `Gunakan tautan lengkap toko ${platform}, misalnya https://${platform === "Shopee" ? "shopee.co.id" : "www.tokopedia.com"}/namatoko.`,
          `Use a full ${platform} shop URL, e.g. https://${platform === "Shopee" ? "shopee.co.id" : "www.tokopedia.com"}/shopname.`,
        ),
      );
      return;
    }
    setError("");
    const saved = await onAdd({
      id: `manual-${Date.now()}`,
      name: text("product"),
      shopName: text("shop") || tx(locale, "Toko Kompetitor", "Competitor Shop"),
      shopUrl: shopUrl || undefined,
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
        <select className={`${field} sm:col-span-3`} name="platform" aria-label="Marketplace">
          <option>Shopee</option>
          <option>Tokopedia</option>
        </select>
        <input
          className={`${field} sm:col-span-6`}
          name="shopUrl"
          type="url"
          maxLength={2048}
          aria-label={tx(locale, "Link toko kompetitor", "Competitor shop link")}
          placeholder={tx(locale, "Link toko (opsional)", "Shop link (optional)")}
        />
        <button
          className="mercury-btn-primary inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium disabled:opacity-60 sm:col-span-3"
          type="submit"
        >
          <Plus className="size-4" aria-hidden="true" />
          {busy ? tx(locale, "Menyimpan…", "Saving…") : tx(locale, "Tambah", "Add")}
        </button>
      </fieldset>
      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

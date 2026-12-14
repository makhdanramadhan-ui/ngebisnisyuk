import { ExternalLink, Plus } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";
import { getOnlineExtras, updateOnlineExtras } from "@/lib/client/onlineStorage";
import { isShopUrl, type OnlineCompetitor } from "@/lib/online/types";

const field =
  "h-10 min-w-0 rounded-xl border border-line/12 bg-surface px-3 text-xs text-strong placeholder:text-muted";
const linkStyle =
  "inline-flex items-center gap-1 text-accent-soft underline underline-offset-2 hover:text-strong";

export function CompetitorLinks({
  item,
  reportId,
  editable,
}: {
  item: OnlineCompetitor;
  reportId: string;
  editable: boolean;
}) {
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
            aria-label={`${direct ? "Buka" : "Cari"} toko ${shopName} di ${platform}`}
          >
            {direct ? "Buka toko" : "Cari toko"}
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
            className="underline underline-offset-2 hover:text-strong"
            aria-label={`${direct ? "Ubah" : "Tambah"} link toko ${shopName}`}
            onClick={() => setEditing(true)}
          >
            {direct ? "Ubah link" : "Tambah link"}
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
            aria-label={`Link toko ${shopName}`}
            placeholder="https://…"
          />
          <button
            type="button"
            className="text-accent-soft"
            onClick={() => {
              const input = inputRef.current;
              if (!input) return;
              const value = input.value.trim();
              if (value && !isShopUrl(value, platform)) {
                setError(`Gunakan URL HTTPS toko ${platform}.`);
                return;
              }
              const shopUrls = { ...getOnlineExtras(reportId).shopUrls, [key]: value };
              updateOnlineExtras(reportId, { shopUrls });
              if (getOnlineExtras(reportId).shopUrls?.[key] !== value) {
                setError("Link gagal disimpan di perangkat ini.");
                return;
              }
              setShopUrl(value);
              setError("");
              setEditing(false);
            }}
          >
            Simpan
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setEditing(false);
            }}
          >
            Batal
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
            aria-label={`Lihat produk ${item.name}`}
          >
            Lihat produk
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
        `Gunakan tautan lengkap toko ${platform}, misalnya https://${platform === "Shopee" ? "shopee.co.id" : "www.tokopedia.com"}/namatoko.`,
      );
      return;
    }
    setError("");
    const saved = await onAdd({
      id: `manual-${Date.now()}`,
      name: text("product"),
      shopName: text("shop") || "Toko Kompetitor",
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
          aria-label="Nama produk kompetitor"
          placeholder="Nama produk kompetitor"
        />
        <input
          className={`${field} sm:col-span-3`}
          name="shop"
          maxLength={100}
          aria-label="Nama toko"
          placeholder="Nama toko"
        />
        <input
          className={`${field} sm:col-span-3`}
          name="price"
          type="number"
          required
          min={1}
          aria-label="Harga (Rp)"
          placeholder="Harga (Rp)"
        />
        <input
          className={`${field} sm:col-span-2`}
          name="sold"
          type="number"
          min={0}
          aria-label="Terjual per bulan"
          placeholder="Terjual/bln"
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
          aria-label="Link toko kompetitor"
          placeholder="Link toko (opsional)"
        />
        <button
          className="mercury-btn-primary inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-medium disabled:opacity-60 sm:col-span-3"
          type="submit"
        >
          <Plus className="size-4" aria-hidden="true" />
          {busy ? "Menyimpan…" : "Tambah"}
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

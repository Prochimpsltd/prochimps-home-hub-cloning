import { useState, type ReactNode } from "react";
import { Loader2, Upload } from "lucide-react";
import type { CollectionInfo } from "@/lib/shopify";
import type { LinkTarget } from "@/lib/site-config";
import { uploadSiteMedia } from "@/lib/admin-config";

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="block text-xs font-bold uppercase tracking-wide text-muted-foreground">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-muted-foreground">{hint}</span>}
    </label>
  );
}

const inputClass =
  "mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm outline-none focus:border-brand";

export function TextInput({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <input
      className={inputClass}
      value={value}
      placeholder={placeholder}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}

export function TargetSelect({
  value,
  onChange,
}: {
  value: LinkTarget;
  onChange: (v: LinkTarget) => void;
}) {
  return (
    <select
      className={inputClass}
      value={value}
      onChange={(e) => onChange(e.target.value === "new" ? "new" : "same")}
    >
      <option value="same">Same tab</option>
      <option value="new">New tab</option>
    </select>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
        checked
          ? "border-brand bg-brand/10 text-brand"
          : "border-border bg-background text-muted-foreground"
      }`}
    >
      <span
        className={`h-2.5 w-2.5 rounded-full ${checked ? "bg-brand" : "bg-muted-foreground/50"}`}
      />
      {label}
    </button>
  );
}

/** Shopify collection picker — the selected collection's live thumbnail is shown. */
export function CollectionSelect({
  value,
  collections,
  onChange,
}: {
  value: string;
  collections: CollectionInfo[];
  onChange: (handle: string) => void;
}) {
  return (
    <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">— none —</option>
      {collections.map((c) => (
        <option key={c.handle} value={c.handle}>
          {c.title}
        </option>
      ))}
    </select>
  );
}

export function ImageUpload({
  value,
  onChange,
  folder,
  hint,
  aspect = "aspect-video",
}: {
  value?: string | undefined;
  onChange: (url: string | undefined) => void;
  folder: string;
  hint?: string;
  aspect?: string;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div>
      <div className={`${aspect} w-full overflow-hidden rounded-md border border-border bg-surface`}>
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <div className="grid h-full w-full place-items-center text-xs text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-surface">
          {busy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          ) : (
            <Upload className="h-3.5 w-3.5" aria-hidden />
          )}
          Upload
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(null);
              try {
                onChange(await uploadSiteMedia(file, folder));
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setBusy(false);
                e.target.value = "";
              }
            }}
          />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange(undefined)}
            className="rounded-full border border-border px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-surface"
          >
            Clear
          </button>
        )}
      </div>
      {hint && <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>}
      {error && <p className="mt-1 text-[11px] text-destructive">{error}</p>}
    </div>
  );
}

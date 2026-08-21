import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Eye, EyeOff, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  CollectionSelect,
  Field,
  ImageUpload,
  TargetSelect,
  TextInput,
  Toggle,
} from "@/components/admin/controls";
import { SetupNotice } from "@/components/admin/SetupNotice";
import { saveSiteConfig } from "@/lib/admin-config";
import { clearLocalDraft, readLocalDraft, writeLocalDraft } from "@/lib/admin-draft";
import type { CollectionInfo } from "@/lib/shopify";
import { collectionsQuery, collectionTilesQuery } from "@/lib/shopify-queries";
import {
  BANNER_SIZES,
  DEFAULT_CONFIG,
  siteConfigQuery,
  type HomeCard,
  type SiteConfig,
} from "@/lib/site-config";

export const Route = createFileRoute("/admin/")({ component: HomeEditor });

function HomeEditor() {
  const qc = useQueryClient();
  const saved = useQuery(siteConfigQuery());
  const collections = useQuery(collectionsQuery()).data ?? [];
  const [draft, setDraft] = useState<SiteConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoState, setAutoState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Restore this device's unsaved edits first, then fall back to what's live.
  useEffect(() => {
    if (draft) return;
    const local = readLocalDraft();
    if (local) {
      setDraft(local);
      dirty.current = true;
      return;
    }
    if (saved.isFetched && saved.data) setDraft(saved.data);
  }, [saved.data, saved.isFetched, draft]);

  const persist = useCallback(
    async (config: SiteConfig) => {
      setAutoState("saving");
      try {
        await saveSiteConfig(config);
        qc.setQueryData(["site-config"], config);
        clearLocalDraft();
        dirty.current = false;
        setAutoState("saved");
      } catch (err) {
        setAutoState("error");
        toast.error(err instanceof Error ? err.message : "Autosave failed");
        throw err;
      }
    },
    [qc],
  );

  // Debounced autosave — an uploaded banner is stored without pressing Publish.
  useEffect(() => {
    if (!draft || !dirty.current) return;
    writeLocalDraft(draft);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      void persist(draft).catch(() => {});
    }, 900);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [draft, persist]);


  const tileHandles = useMemo(
    () =>
      draft
        ? Array.from(
            new Set([
              ...draft.cards.flatMap((c) => c.tiles.map((t) => t.handle)),
              ...draft.quick.order,
            ]),
          ).filter(Boolean)
        : [],
    [draft],
  );
  const tiles =
    useQuery({ ...collectionTilesQuery(tileHandles), enabled: tileHandles.length > 0 }).data ?? {};

  if (!draft) {
    return (
      <div className="grid h-64 place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden />
      </div>
    );
  }

  const patch = (next: Partial<SiteConfig>) => {
    dirty.current = true;
    setDraft({ ...draft, ...next });
  };
  const patchCard = (id: string, next: Partial<HomeCard>) =>
    patch({ cards: draft.cards.map((c) => (c.id === id ? { ...c, ...next } : c)) });

  async function save() {
    setBusy(true);
    try {
      await persist(draft!);
      void qc.invalidateQueries({ queryKey: ["site-config"] });
      toast.success("Home page updated — live now");
    } catch {
      /* persist already surfaced the error */
    } finally {
      setBusy(false);
    }
  }

  const quickList = draft.quick.order;


  return (
    <div className="pb-24">
      <SetupNotice />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Home page</h1>
          <p className="text-sm text-muted-foreground">
            Banner, collection cards and the category strip — exactly as they appear on the home
            page.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-muted-foreground">
            {autoState === "saving"
              ? "Saving…"
              : autoState === "saved"
                ? "All changes saved"
                : autoState === "error"
                  ? "Not saved — retry Publish"
                  : "Changes save automatically"}
          </span>
          <button
            onClick={() => {
              clearLocalDraft();
              dirty.current = false;
              setDraft(saved.data ?? DEFAULT_CONFIG);
            }}
            className="rounded-full border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
          >
            Reset
          </button>

          <button
            onClick={() => void save()}
            disabled={busy}
            className="flex items-center gap-2 rounded-full bg-brand-gradient px-5 py-2 text-sm font-bold text-brand-foreground disabled:opacity-60"
          >
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Save className="h-4 w-4" aria-hidden />
            )}
            Publish
          </button>
        </div>
      </div>

      {/* ---------------------------------- banner --------------------------------- */}
      <section className="mt-5 rounded-xl bg-background p-4 shadow-card sm:p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-black">Hero banner</h2>
          <Toggle
            checked={draft.banner.visible}
            onChange={(v) => patch({ banner: { ...draft.banner, visible: v } })}
            label={draft.banner.visible ? "Visible" : "Hidden"}
          />
        </div>

        <p className="mt-1 text-sm text-muted-foreground">
          Add as many banners as you like — mobile shows them as swipeable rounded portrait cards,
          desktop rotates them automatically.
        </p>

        <div className="mt-4 space-y-3">
          {draft.banner.slides.map((slide, index) => {
            const patchSlide = (next: Partial<typeof slide>) =>
              patch({
                banner: {
                  ...draft.banner,
                  slides: draft.banner.slides.map((s) => (s.id === slide.id ? { ...s, ...next } : s)),
                },
              });
            const move = (dir: -1 | 1) => {
              const to = index + dir;
              if (to < 0 || to >= draft.banner.slides.length) return;
              const list = [...draft.banner.slides];
              const [item] = list.splice(index, 1);
              list.splice(to, 0, item!);
              patch({ banner: { ...draft.banner, slides: list } });
            };
            return (
              <div key={slide.id} className="rounded-xl border border-border p-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black">Banner {index + 1}</span>
                  <button
                    onClick={() => move(-1)}
                    className="ml-auto rounded-md border border-border px-2 py-1 text-xs font-bold hover:bg-surface"
                  >
                    ↑
                  </button>
                  <button
                    onClick={() => move(1)}
                    className="rounded-md border border-border px-2 py-1 text-xs font-bold hover:bg-surface"
                  >
                    ↓
                  </button>
                  <button
                    onClick={() =>
                      patch({
                        banner: {
                          ...draft.banner,
                          slides: draft.banner.slides.filter((s) => s.id !== slide.id),
                        },
                      })
                    }
                    aria-label="Remove banner"
                    className="rounded-md border border-border px-2 py-1 text-xs font-bold text-destructive hover:bg-surface"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </div>
                <div className="mt-3 grid gap-4 md:grid-cols-2">
                  <ImageUpload
                    value={slide.desktopImage}
                    onChange={(url) => patchSlide({ desktopImage: url })}
                    folder="banners/desktop"
                    hint={`Desktop — ${BANNER_SIZES.desktop.label}`}
                    aspect="aspect-[2400/520]"
                  />
                  <ImageUpload
                    value={slide.mobileImage}
                    onChange={(url) => patchSlide({ mobileImage: url })}
                    folder="banners/mobile"
                    hint={`Mobile — ${BANNER_SIZES.mobile.label}`}
                    aspect="aspect-[3/4]"
                  />
                </div>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <Field label="Link" hint="/c/handle or a full URL">
                    <TextInput
                      value={slide.href ?? ""}
                      onChange={(v) => patchSlide({ href: v })}
                    />
                  </Field>
                  <Field label="Opens in">
                    <TargetSelect
                      value={slide.target ?? "same"}
                      onChange={(v) => patchSlide({ target: v })}
                    />
                  </Field>
                  <Field label="Image alt text">
                    <TextInput value={slide.alt ?? ""} onChange={(v) => patchSlide({ alt: v })} />
                  </Field>
                </div>
              </div>
            );
          })}
        </div>

        <button
          onClick={() =>
            patch({
              banner: {
                ...draft.banner,
                slides: [
                  ...draft.banner.slides,
                  { id: `slide-${Date.now()}`, target: "same" as const },
                ],
              },
            })
          }
          className="mt-3 flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
        >
          <Plus className="h-4 w-4" aria-hidden /> Add banner
        </button>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Eyebrow">
            <TextInput
              value={draft.banner.eyebrow}
              onChange={(v) => patch({ banner: { ...draft.banner, eyebrow: v } })}
            />
          </Field>
          <Field label="Heading">
            <TextInput
              value={draft.banner.heading}
              onChange={(v) => patch({ banner: { ...draft.banner, heading: v } })}
            />
          </Field>
          <Field label="Subheading">
            <TextInput
              value={draft.banner.subheading}
              onChange={(v) => patch({ banner: { ...draft.banner, subheading: v } })}
            />
          </Field>
          <Field label="Button label">
            <TextInput
              value={draft.banner.ctaLabel}
              onChange={(v) => patch({ banner: { ...draft.banner, ctaLabel: v } })}
            />
          </Field>
          <Field label="Link" hint="Internal path like /c/air-conditioners or a full URL.">
            <TextInput
              value={draft.banner.href}
              onChange={(v) => patch({ banner: { ...draft.banner, href: v } })}
            />
          </Field>
          <Field label="Opens in">
            <TargetSelect
              value={draft.banner.target}
              onChange={(v) => patch({ banner: { ...draft.banner, target: v } })}
            />
          </Field>
        </div>
      </section>

      {/* ------------------------------- collection cards -------------------------- */}
      <section className="mt-5 rounded-xl bg-background p-4 shadow-card sm:p-5">
        <h2 className="text-lg font-black">Collection cards</h2>
        <p className="text-sm text-muted-foreground">
          Each card matches a card on the home page. Pick a Shopify collection to use its live
          thumbnail, or upload your own image and set a custom name and link.
        </p>

        <div className="mt-4 space-y-3">
          {draft.cards.map((card, index) => (
            <CardEditor
              key={card.id}
              card={card}
              index={index}
              collections={collections}
              tiles={tiles}
              onChange={(next) => patchCard(card.id, next)}
              onRemove={() => patch({ cards: draft.cards.filter((c) => c.id !== card.id) })}
              onMove={(dir) => {
                const to = index + dir;
                if (to < 0 || to >= draft.cards.length) return;
                const list = [...draft.cards];
                const [item] = list.splice(index, 1);
                list.splice(to, 0, item!);
                patch({ cards: list });
              }}
            />
          ))}
        </div>

        <button
          onClick={() =>
            patch({
              cards: [
                ...draft.cards,
                {
                  id: `card-${Date.now()}`,
                  title: "New card",
                  linkLabel: "See more",
                  handle: "",
                  target: "same",
                  layout: "quad",
                  visible: true,
                  tiles: [],
                },
              ],
            })
          }
          className="mt-3 flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
        >
          <Plus className="h-4 w-4" aria-hidden /> Add card
        </button>
      </section>

      {/* ------------------------------ shop by category --------------------------- */}
      <section className="mt-5 rounded-xl bg-background p-4 shadow-card sm:p-5">
        <h2 className="text-lg font-black">Shop by category strip</h2>
        <p className="text-sm text-muted-foreground">
          Names and images come live from Shopify. Just choose what shows.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {collections.map((c) => {
            const included = quickList.includes(c.handle) && !draft.quick.hidden.includes(c.handle);
            return (
              <button
                key={c.handle}
                onClick={() => {
                  const inOrder = quickList.includes(c.handle);
                  if (!inOrder) {
                    patch({
                      quick: {
                        order: [...quickList, c.handle],
                        hidden: draft.quick.hidden.filter((h) => h !== c.handle),
                      },
                    });
                  } else if (included) {
                    patch({
                      quick: { order: quickList, hidden: [...draft.quick.hidden, c.handle] },
                    });
                  } else {
                    patch({
                      quick: {
                        order: quickList,
                        hidden: draft.quick.hidden.filter((h) => h !== c.handle),
                      },
                    });
                  }
                }}
                className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs font-bold transition-colors ${
                  included ? "border-brand bg-brand/10 text-brand" : "border-border text-muted-foreground"
                }`}
              >
                {tiles[c.handle]?.image || c.image ? (
                  <img
                    src={tiles[c.handle]?.image ?? c.image ?? ""}
                    alt=""
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span className="h-6 w-6 rounded-full bg-surface" />
                )}
                {c.title}
                {included ? (
                  <Eye className="h-3.5 w-3.5" aria-hidden />
                ) : (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* ------------------------------ pages & rooms ----------------------------- */}
      <section className="mt-5 rounded-xl bg-background p-4 shadow-card sm:p-5">
        <h2 className="text-lg font-black">Pages &amp; rooms</h2>
        <p className="text-sm text-muted-foreground">
          Choose which Shopify collection powers Today's Deals, Clearance and each “Shop by room”
          footer link. Leave a collection empty to fall back to the whole catalogue.
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Today's Deals collection">
            <CollectionSelect
              value={draft.pages.dealsHandle}
              collections={collections}
              onChange={(handle) => patch({ pages: { ...draft.pages, dealsHandle: handle } })}
            />
          </Field>
          <Field label="Clearance collection">
            <CollectionSelect
              value={draft.pages.clearanceHandle}
              collections={collections}
              onChange={(handle) => patch({ pages: { ...draft.pages, clearanceHandle: handle } })}
            />
          </Field>
        </div>

        <h3 className="mt-5 text-sm font-black uppercase tracking-wide text-muted-foreground">
          Shop by room
        </h3>
        <div className="mt-2 space-y-3">
          {draft.pages.rooms.map((room, i) => (
            <div key={room.id} className="grid gap-3 rounded-lg border border-border p-3 sm:grid-cols-2">
              <Field label="Room label">
                <TextInput
                  value={room.label}
                  onChange={(label) =>
                    patch({
                      pages: {
                        ...draft.pages,
                        rooms: draft.pages.rooms.map((r, j) =>
                          j === i ? { ...r, label } : r,
                        ),
                      },
                    })
                  }
                />
              </Field>
              <Field label="Collection">
                <CollectionSelect
                  value={room.handle}
                  collections={collections}
                  onChange={(handle) =>
                    patch({
                      pages: {
                        ...draft.pages,
                        rooms: draft.pages.rooms.map((r, j) =>
                          j === i ? { ...r, handle } : r,
                        ),
                      },
                    })
                  }
                />
              </Field>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}


/* ------------------------------- card editor ------------------------------- */

function CardEditor({
  card,
  index,
  collections,
  tiles,
  onChange,
  onRemove,
  onMove,
}: {
  card: HomeCard;
  index: number;
  collections: CollectionInfo[];
  tiles: Record<string, { title: string; image?: string }>;
  onChange: (next: Partial<HomeCard>) => void;
  onRemove: () => void;
  onMove: (dir: 1 | -1) => void;
}) {
  const [open, setOpen] = useState(index === 0);
  const max = card.layout === "single" ? 1 : 4;

  return (
    <div className="rounded-lg border border-border">
      <div className="flex items-center gap-2 p-3">
        <button
          onClick={() => setOpen(!open)}
          className="flex min-w-0 flex-1 items-center gap-2 text-left"
        >
          <ChevronDown
            className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            aria-hidden
          />
          <span className="truncate text-sm font-black">{card.title || "Untitled card"}</span>
          <span className="shrink-0 text-[11px] text-muted-foreground">{card.layout}</span>
        </button>
        <Toggle
          checked={card.visible}
          onChange={(v) => onChange({ visible: v })}
          label={card.visible ? "On" : "Off"}
        />
        <button
          onClick={() => onMove(-1)}
          className="rounded border border-border px-2 py-1 text-xs font-bold"
          aria-label="Move up"
        >
          ↑
        </button>
        <button
          onClick={() => onMove(1)}
          className="rounded border border-border px-2 py-1 text-xs font-bold"
          aria-label="Move down"
        >
          ↓
        </button>
        <button onClick={onRemove} aria-label="Delete card" className="p-1 text-destructive">
          <Trash2 className="h-4 w-4" aria-hidden />
        </button>
      </div>

      {open && (
        <div className="border-t border-border p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Card heading">
              <TextInput value={card.title} onChange={(v) => onChange({ title: v })} />
            </Field>
            <Field label="Bottom link text">
              <TextInput value={card.linkLabel} onChange={(v) => onChange({ linkLabel: v })} />
            </Field>
            <Field label="Link collection (Shopify)">
              <CollectionSelect
                value={card.handle}
                collections={collections}
                onChange={(h) => onChange({ handle: h })}
              />
            </Field>
            <Field label="Custom link (optional)" hint="Overrides the collection link above.">
              <TextInput
                value={card.href ?? ""}
                onChange={(v) => onChange({ href: v ? v : undefined })}
              />
            </Field>
            <Field label="Opens in">
              <TargetSelect value={card.target} onChange={(v) => onChange({ target: v })} />
            </Field>
            <Field label="Layout">
              <select
                className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
                value={card.layout}
                onChange={(e) =>
                  onChange({
                    layout: e.target.value === "single" ? "single" : "quad",
                    tiles: card.tiles.slice(0, e.target.value === "single" ? 1 : 4),
                  })
                }
              >
                <option value="quad">4 tiles</option>
                <option value="single">1 large tile</option>
              </select>
            </Field>
          </div>

          <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Tiles ({card.tiles.length}/{max})
          </p>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {card.tiles.map((tile, i) => {
              const live = tiles[tile.handle];
              return (
                <div key={`${tile.handle}-${i}`} className="rounded-lg border border-border p-3">
                  <div className="flex items-start gap-3">
                    <img
                      src={tile.image ?? live?.image ?? ""}
                      alt=""
                      className="h-16 w-16 shrink-0 rounded-md bg-surface object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold">
                        {tile.title ?? live?.title ?? tile.handle}
                      </p>
                      <button
                        onClick={() =>
                          onChange({ tiles: card.tiles.filter((_, idx) => idx !== i) })
                        }
                        className="mt-1 text-[11px] font-bold text-destructive"
                      >
                        Remove tile
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 space-y-2">
                    <Field label="Shopify collection">
                      <CollectionSelect
                        value={tile.handle}
                        collections={collections}
                        onChange={(h) =>
                          onChange({
                            tiles: card.tiles.map((t, idx) => (idx === i ? { ...t, handle: h } : t)),
                          })
                        }
                      />
                    </Field>
                    <Field label="Name override" hint="Leave empty to use the Shopify name.">
                      <TextInput
                        value={tile.title ?? ""}
                        onChange={(v) =>
                          onChange({
                            tiles: card.tiles.map((t, idx) =>
                              idx === i ? { ...t, title: v || undefined } : t,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label="Custom link (optional)">
                      <TextInput
                        value={tile.href ?? ""}
                        onChange={(v) =>
                          onChange({
                            tiles: card.tiles.map((t, idx) =>
                              idx === i ? { ...t, href: v || undefined } : t,
                            ),
                          })
                        }
                      />
                    </Field>
                    <Field label="Opens in">
                      <TargetSelect
                        value={tile.target ?? "same"}
                        onChange={(v) =>
                          onChange({
                            tiles: card.tiles.map((t, idx) => (idx === i ? { ...t, target: v } : t)),
                          })
                        }
                      />
                    </Field>
                    <Field label="Image override" hint="Leave empty to use the collection image.">
                      <ImageUpload
                        value={tile.image}
                        onChange={(url) =>
                          onChange({
                            tiles: card.tiles.map((t, idx) =>
                              idx === i ? { ...t, image: url } : t,
                            ),
                          })
                        }
                        folder="tiles"
                        aspect="aspect-square"
                      />
                    </Field>
                  </div>
                </div>
              );
            })}
          </div>

          {card.tiles.length < max && (
            <button
              onClick={() => onChange({ tiles: [...card.tiles, { handle: "" }] })}
              className="mt-3 flex items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-xs font-bold hover:bg-surface"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden /> Add tile
            </button>
          )}
        </div>
      )}
    </div>
  );
}

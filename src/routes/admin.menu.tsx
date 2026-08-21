import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Field, TargetSelect, TextInput, Toggle } from "@/components/admin/controls";
import { saveSiteConfig } from "@/lib/admin-config";
import { clearLocalDraft, readLocalDraft, writeLocalDraft } from "@/lib/admin-draft";
import { collectionsQuery } from "@/lib/shopify-queries";
import { siteConfigQuery, type MenuItem, type SiteConfig } from "@/lib/site-config";

export const Route = createFileRoute("/admin/menu")({ component: MenuEditor });

function MenuEditor() {
  const qc = useQueryClient();
  const saved = useQuery(siteConfigQuery());
  const collections = useQuery(collectionsQuery()).data ?? [];
  const [draft, setDraft] = useState<SiteConfig | null>(null);
  const [busy, setBusy] = useState(false);
  const [autoState, setAutoState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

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

  if (!draft) {
    return (
      <div className="grid h-64 place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-brand" aria-hidden />
      </div>
    );
  }

  const setMenu = (menu: MenuItem[]) => {
    dirty.current = true;
    setDraft({ ...draft, menu });
  };

  async function save() {
    setBusy(true);
    try {
      await persist(draft!);
      void qc.invalidateQueries({ queryKey: ["site-config"] });
      toast.success("Menu updated — live now");
    } catch {
      /* persist already surfaced the error */
    } finally {
      setBusy(false);
    }
  }


  return (
    <div className="pb-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black">Menu (ALL)</h1>
          <p className="text-sm text-muted-foreground">
            Top-level items show in the header row. Sub-items appear inside the ALL menu.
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
              setDraft(saved.data ?? null);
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

      <section className="mt-5 space-y-3">
        {draft.menu.map((item, index) => (
          <div key={item.id} className="rounded-xl bg-background p-4 shadow-card">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-sm font-black">{item.label || "Untitled"}</span>
              <Toggle
                checked={item.visible}
                onChange={(v) => setMenu(patchAt(draft.menu, index, { visible: v }))}
                label={item.visible ? "Visible" : "Hidden"}
              />
              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={() => setMenu(move(draft.menu, index, -1))}
                  className="rounded border border-border px-2 py-1 text-xs font-bold"
                  aria-label="Move up"
                >
                  ↑
                </button>
                <button
                  onClick={() => setMenu(move(draft.menu, index, 1))}
                  className="rounded border border-border px-2 py-1 text-xs font-bold"
                  aria-label="Move down"
                >
                  ↓
                </button>
                <button
                  onClick={() => setMenu(draft.menu.filter((_, i) => i !== index))}
                  aria-label="Delete item"
                  className="p-1 text-destructive"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <Field label="Label">
                <TextInput
                  value={item.label}
                  onChange={(v) => setMenu(patchAt(draft.menu, index, { label: v }))}
                />
              </Field>
              <Field label="Link">
                <TextInput
                  value={item.href}
                  onChange={(v) => setMenu(patchAt(draft.menu, index, { href: v }))}
                />
              </Field>
              <Field label="Opens in">
                <TargetSelect
                  value={item.target}
                  onChange={(v) => setMenu(patchAt(draft.menu, index, { target: v }))}
                />
              </Field>
            </div>

            <p className="mt-4 text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Sub-categories
            </p>
            <div className="mt-2 space-y-2">
              {item.children.map((child, ci) => (
                <div
                  key={child.id}
                  className="grid gap-2 rounded-lg border border-border p-2 sm:grid-cols-[1fr_1fr_auto_auto_auto]"
                >
                  <TextInput
                    value={child.label}
                    placeholder="Label"
                    onChange={(v) =>
                      setMenu(
                        patchAt(draft.menu, index, {
                          children: patchAt(item.children, ci, { label: v }),
                        }),
                      )
                    }
                  />
                  <select
                    className="mt-1 w-full rounded-md border border-border bg-background px-2 py-2 text-sm"
                    value={child.href}
                    onChange={(e) =>
                      setMenu(
                        patchAt(draft.menu, index, {
                          children: patchAt(item.children, ci, { href: e.target.value }),
                        }),
                      )
                    }
                  >
                    <option value={child.href}>{child.href || "— pick a collection —"}</option>
                    {collections.map((c) => (
                      <option key={c.handle} value={`/c/${c.handle}`}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                  <TargetSelect
                    value={child.target}
                    onChange={(v) =>
                      setMenu(
                        patchAt(draft.menu, index, {
                          children: patchAt(item.children, ci, { target: v }),
                        }),
                      )
                    }
                  />
                  <Toggle
                    checked={child.visible}
                    onChange={(v) =>
                      setMenu(
                        patchAt(draft.menu, index, {
                          children: patchAt(item.children, ci, { visible: v }),
                        }),
                      )
                    }
                    label={child.visible ? "On" : "Off"}
                  />
                  <button
                    onClick={() =>
                      setMenu(
                        patchAt(draft.menu, index, {
                          children: item.children.filter((_, i) => i !== ci),
                        }),
                      )
                    }
                    aria-label="Delete sub-category"
                    className="p-1 text-destructive"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </button>
                </div>
              ))}
            </div>

            <button
              onClick={() =>
                setMenu(
                  patchAt(draft.menu, index, {
                    children: [
                      ...item.children,
                      {
                        id: `sub-${Date.now()}`,
                        label: "",
                        href: "",
                        target: "same" as const,
                        visible: true,
                        children: [],
                      },
                    ],
                  }),
                )
              }
              className="mt-2 flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-bold hover:bg-surface"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden /> Add sub-category
            </button>
          </div>
        ))}
      </section>

      <button
        onClick={() =>
          setMenu([
            ...draft.menu,
            {
              id: `item-${Date.now()}`,
              label: "New item",
              href: "/",
              target: "same",
              visible: true,
              children: [],
            },
          ])
        }
        className="mt-3 flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-bold hover:bg-surface"
      >
        <Plus className="h-4 w-4" aria-hidden /> Add menu item
      </button>
    </div>
  );
}

function patchAt<T>(list: T[], index: number, next: Partial<T>): T[] {
  return list.map((item, i) => (i === index ? { ...item, ...next } : item));
}

function move<T>(list: T[], index: number, dir: 1 | -1): T[] {
  const to = index + dir;
  if (to < 0 || to >= list.length) return list;
  const copy = [...list];
  const [item] = copy.splice(index, 1);
  copy.splice(to, 0, item!);
  return copy;
}

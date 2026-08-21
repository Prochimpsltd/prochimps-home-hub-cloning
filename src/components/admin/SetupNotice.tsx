import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Check, ChevronDown, Copy, RefreshCw } from "lucide-react";
import { SETUP_SQL, checkAdminBackend } from "@/lib/admin-config";
import { SUPABASE_URL } from "@/integrations/supabase/client";

const projectRef = SUPABASE_URL.replace(/^https?:\/\//, "").split(".")[0] ?? "";
const sqlEditorUrl = `https://supabase.com/dashboard/project/${projectRef}/sql/new`;

/** Shown only when the Supabase project is missing the bucket / write policies. */
export function SetupNotice() {
  const check = useQuery({
    queryKey: ["admin-backend-check"],
    queryFn: checkAdminBackend,
    staleTime: 30_000,
  });
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  if (check.isLoading || check.data?.ok) return null;

  return (
    <div className="mb-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left text-sm font-bold"
      >
        <AlertTriangle className="h-4 w-4 text-destructive" aria-hidden />
        Backend setup needed — banner uploads will fail until this is run
        <ChevronDown
          className={`ml-auto h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden
        />
      </button>

      {open && (
        <div className="mt-3 space-y-3 text-xs text-muted-foreground">
          <p>
            {check.data?.storage === false &&
              "The site-media storage bucket is missing or not readable. "}
            {check.data?.config === false && "The site_config table isn’t reachable. "}
            Run the SQL below once in your Supabase SQL editor, then press Re-check.
          </p>
          <pre className="max-h-64 overflow-auto rounded-md border border-border bg-background p-3 text-[11px] leading-relaxed">
            {SETUP_SQL}
          </pre>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(SETUP_SQL);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-bold hover:bg-surface"
            >
              {copied ? (
                <Check className="h-3.5 w-3.5" aria-hidden />
              ) : (
                <Copy className="h-3.5 w-3.5" aria-hidden />
              )}
              {copied ? "Copied" : "Copy SQL"}
            </button>
            <a
              href={sqlEditorUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-bold hover:bg-surface"
            >
              Open Supabase SQL editor
            </a>
            <button
              type="button"
              onClick={() => void check.refetch()}
              className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 font-bold hover:bg-surface"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${check.isFetching ? "animate-spin" : ""}`} aria-hidden />
              Re-check
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

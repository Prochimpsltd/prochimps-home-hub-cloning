import { SUPER_ADMIN_EMAIL, supabaseAuth } from "@/integrations/supabase/auth-client";
import { SITE_CONFIG_KEY, type SiteConfig } from "./site-config";

export const SITE_MEDIA_BUCKET = "site-media";

/** SQL the store owner runs once in Supabase → SQL editor to enable the panel. */
export const SETUP_SQL = `insert into storage.buckets (id, name, public)
values ('site-media', 'site-media', true)
on conflict (id) do update set public = true;

drop policy if exists "site-media public read" on storage.objects;
create policy "site-media public read" on storage.objects
  for select to anon, authenticated using (bucket_id = 'site-media');

drop policy if exists "site-media admin write" on storage.objects;
create policy "site-media admin write" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'site-media');

drop policy if exists "site-media admin update" on storage.objects;
create policy "site-media admin update" on storage.objects
  for update to anon, authenticated using (bucket_id = 'site-media')
  with check (bucket_id = 'site-media');

drop policy if exists "site-media admin delete" on storage.objects;
create policy "site-media admin delete" on storage.objects
  for delete to anon, authenticated using (bucket_id = 'site-media');

grant select, insert, update on public.site_config to anon;

drop policy if exists "site_config admin insert" on public.site_config;
create policy "site_config admin insert" on public.site_config
  for insert to anon, authenticated with check (key = 'home');

drop policy if exists "site_config admin update" on public.site_config;
create policy "site_config admin update" on public.site_config
  for update to anon, authenticated using (key = 'home') with check (key = 'home');`;

const SETUP_HINT =
  "Storage isn't set up in your Supabase project yet. Open the “Backend setup needed” box at the top of this page and run the SQL once in Supabase → SQL editor.";

/** Saves the editable home-page configuration. */
export async function saveSiteConfig(config: SiteConfig) {
  const { error } = await supabaseAuth.from("site_config").upsert(
    {
      key: SITE_CONFIG_KEY,
      value: config,
      updated_at: new Date().toISOString(),
      updated_by: SUPER_ADMIN_EMAIL,
    },
    { onConflict: "key" },
  );
  if (error) {
    if (/permission|policy|row-level/i.test(error.message)) {
      throw new Error(`Saving is blocked by database permissions. ${SETUP_HINT}`);
    }
    throw error;
  }
}

/** Uploads an image to the public `site-media` bucket and returns its URL. */
export async function uploadSiteMedia(file: File, folder = "banners") {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const opts = { cacheControl: "31536000", upsert: false, contentType: file.type };

  let { error } = await supabaseAuth.storage.from(SITE_MEDIA_BUCKET).upload(path, file, opts);

  // Self-heal: the bucket may simply not exist yet in this Supabase project.
  if (error && /bucket not found/i.test(error.message)) {
    const created = await supabaseAuth.storage.createBucket(SITE_MEDIA_BUCKET, { public: true });
    if (created.error) throw new Error(`Bucket "site-media" is missing. ${SETUP_HINT}`);
    ({ error } = await supabaseAuth.storage.from(SITE_MEDIA_BUCKET).upload(path, file, opts));
  }

  if (error) {
    if (/permission|policy|row-level|unauthor/i.test(error.message)) {
      throw new Error(`Upload blocked by storage permissions. ${SETUP_HINT}`);
    }
    throw error;
  }

  return supabaseAuth.storage.from(SITE_MEDIA_BUCKET).getPublicUrl(path).data.publicUrl;
}

export type BackendCheck = { ok: boolean; storage: boolean; config: boolean; message?: string };

/** Quick health check so the panel can tell the owner exactly what to fix. */
export async function checkAdminBackend(): Promise<BackendCheck> {
  const storage = await supabaseAuth.storage.from(SITE_MEDIA_BUCKET).list("", { limit: 1 });
  const storageOk = !storage.error;

  const probe = await supabaseAuth
    .from("site_config")
    .select("key")
    .eq("key", SITE_CONFIG_KEY)
    .maybeSingle();
  const configOk = !probe.error;

  return {
    ok: storageOk && configOk,
    storage: storageOk,
    config: configOk,
    ...(storage.error?.message ? { message: storage.error.message } : {}),
  };
}

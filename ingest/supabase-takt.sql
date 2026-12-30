-- Takt für den Feed-Abruf: Supabase startet den GitHub-Workflow alle 15 Minuten.
--
-- Warum: GitHub erzeugt Läufe aus `schedule` seit Herbst 2026 oft Stunden zu spät oder
-- gar nicht. Von Hand oder per API gestartete Läufe (workflow_dispatch) beginnen dagegen
-- nach Sekunden. pg_cron ruft deshalb alle 15 Minuten die Dispatch-API auf.
--
-- 1. Token auf GitHub anlegen (Formular ist vorausgefüllt, nur das Repo noch auswählen):
--    https://github.com/settings/personal-access-tokens/new?name=PRISM-Takt&description=Startet%20den%20PRISM-Feed-Abruf&target_name=philiphohn&expires_in=365&actions=write
--      Repository access: Only select repositories → philiphohn/prism
--      Permissions → Repository → Actions: Read and write (Metadata: Read kommt automatisch, sonst nichts)
-- 2. Unten bei `token` das Token einsetzen.
-- 3. Diese Datei komplett im Supabase-Dashboard → SQL Editor ausführen.
--
-- Das Token liegt danach verschlüsselt in der Supabase Vault. Die Datei mit eingesetztem
-- Token nicht speichern oder committen. Zum Erneuern (Token läuft nach einem Jahr ab)
-- dieselbe Datei mit dem neuen Token noch einmal ausführen.

-- Wie in der Supabase-Dokumentation; im Dashboard unter Database → Extensions sichtbar.
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

do $$
declare
  token text := '<TOKEN>';
begin
  if token like '<%' then
    raise exception 'Bitte zuerst das GitHub-Token einsetzen.';
  end if;
  if exists (select 1 from vault.secrets where name = 'github_dispatch_token') then
    perform vault.update_secret(
      (select id from vault.secrets where name = 'github_dispatch_token'), token);
  else
    perform vault.create_secret(token, 'github_dispatch_token', 'Startet den PRISM-Feed-Abruf');
  end if;
end $$;

-- Gleicher Name ersetzt einen bestehenden Auftrag.
select cron.schedule(
  'prism-feed-abruf',
  '*/15 * * * *',
  $$
  select net.http_post(
    url     := 'https://api.github.com/repos/philiphohn/prism/actions/workflows/ingest.yml/dispatches',
    body    := '{"ref": "main"}'::jsonb,
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets
                                     where name = 'github_dispatch_token'),
      'Accept', 'application/vnd.github+json',
      'Content-Type', 'application/json',
      'X-GitHub-Api-Version', '2022-11-28',
      'User-Agent', 'prism-takt'
    ),
    timeout_milliseconds := 10000
  );
  $$
);

-- Prüfen, nach 15 Minuten: Status 204 heißt, GitHub hat den Lauf angenommen.
-- 401 heißt, das Token fehlt, ist abgelaufen oder hat keinen Zugriff auf das Repo.
--   select status_code, created from net._http_response order by created desc limit 5;
--   select status, start_time from cron.job_run_details order by start_time desc limit 5;
--
-- Abschalten:
--   select cron.unschedule('prism-feed-abruf');

import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
const alice = "11111111-1111-4111-8111-111111111111",
  bob = "22222222-2222-4222-8222-222222222222";
test("Postgres migration enforces per-account reads, authenticated writes and atomic revision conflicts", async () => {
  const db = new PGlite();
  try {
    await db.exec(
      `create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;grant usage on schema auth to anon,authenticated;grant execute on function auth.uid() to anon,authenticated;insert into auth.users values('${alice}'),('${bob}');`,
    );
    await db.exec(
      await readFile(
        "supabase/migrations/20261222203942_vox_private_account_progress.sql",
        "utf8",
      ),
    );
    const functions = await db.query(
      "select n.nspname,p.proname,p.prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace where (n.nspname='public' and p.proname='vox_save_progress') or (n.nspname='vox_private' and p.proname='save_progress')",
    );
    assert.equal(
      functions.rows.find((r) => r.nspname === "public").prosecdef,
      false,
    );
    assert.equal(
      functions.rows.find((r) => r.nspname === "vox_private").prosecdef,
      true,
    );
    await db.exec("set role anon");
    await assert.rejects(
      db.query("select * from public.vox_progress"),
      (e) => e.code === "42501",
    );
    await assert.rejects(
      db.query("select public.vox_save_progress('{}'::jsonb,0)"),
      (e) => e.code === "42501",
    );
    await db.exec(
      `reset role;set role authenticated;select set_config('request.jwt.claim.sub','${alice}',false);`,
    );
    const original = {
      version: 1,
      from: "en",
      to: "es",
      courses: {},
      activity: {},
      note: "Alice only",
    };
    const save = async (data, revision) => {
      const r = await db.query(
        "select public.vox_save_progress($1::jsonb,$2::bigint) as saved",
        [JSON.stringify(data), revision],
      );
      return r.rows[0].saved;
    };
    assert.equal((await save(original, 0)).revision, 1);
    await assert.rejects(
      db.query("update public.vox_progress set revision=99"),
      (e) => e.code === "42501",
    );
    await assert.rejects(
      db.query("insert into public.vox_progress(user_id,data) values($1,$2)", [
        bob,
        JSON.stringify(original),
      ]),
      (e) => e.code === "42501",
    );
    assert.equal(
      (await save({ ...original, note: "Newer phone save" }, 1)).revision,
      2,
    );
    await assert.rejects(
      save({ ...original, note: "Stale computer save" }, 1),
      (e) => e.code === "40001",
    );
    assert.equal(
      (await db.query("select data from public.vox_progress")).rows[0].data
        .note,
      "Newer phone save",
    );
    await db.exec(`select set_config('request.jwt.claim.sub','${bob}',false)`);
    assert.equal(
      (await db.query("select * from public.vox_progress")).rows.length,
      0,
      "Bob cannot read Alice",
    );
    await save({ ...original, note: "Bob only", user_id: alice }, 0);
    const rows = await db.query("select user_id,data from public.vox_progress");
    assert.equal(rows.rows.length, 1);
    assert.equal(
      rows.rows[0].user_id,
      bob,
      "A supplied JSON user_id never controls ownership",
    );
    await db.exec(
      `select set_config('request.jwt.claim.sub','${alice}',false)`,
    );
    assert.equal(
      (await db.query("select data from public.vox_progress")).rows[0].data
        .note,
      "Newer phone save",
    );
    await assert.rejects(
      save({ version: 1, courses: [], activity: {} }, 2),
      (e) => e.code === "22023",
    );
    await assert.rejects(
      save({ ...original, note: "x".repeat(524289) }, 2),
      (e) => e.code === "22023",
    );
    await db.exec("select set_config('request.jwt.claim.sub','',false)");
    assert.equal(
      (await db.query("select * from public.vox_progress")).rows.length,
      0,
    );
    await assert.rejects(save(original, 0), (e) => e.code === "42501");
  } finally {
    await db.close();
  }
});

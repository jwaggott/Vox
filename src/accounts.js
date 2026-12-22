import { ProgressSync, ProgressConflict } from "./cloud-sync.js";
export const accountKey = (id) => "vox-account-v1-" + id;
export const metaKey = (id) => accountKey(id) + "-sync";
export function validateConfig(raw) {
  if (!raw?.url && !raw?.publishableKey) return null;
  const url = new URL(raw.url);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    url.pathname !== "/"
  )
    throw Error("Invalid account service URL.");
  const key = String(raw.publishableKey || "");
  if (!key || key.startsWith("sb_secret_"))
    throw Error("Use a public Supabase publishable key, never a secret key.");
  // Reject legacy server-only credentials without interpreting or trusting them.
  // A publishable key is not an authentication credential for an individual user.
  if (!key.startsWith("sb_publishable_"))
    throw Error("Use a Supabase publishable key.");
  return { url: url.origin, publishableKey: key };
}
export class Accounts {
  constructor({ onSession, onStatus = () => {}, onSynced = () => {} }) {
    this.onSession = onSession;
    this.onStatus = onStatus;
    this.client = null;
    this.session = null;
    this.config = null;
    this.sync = new ProgressSync({
      read: (id) => this.read(id),
      write: (data, revision, id) => this.write(data, revision, id),
      onStatus,
      onSynced,
    });
  }
  get enabled() {
    return Boolean(this.client);
  }
  async init() {
    const response = await fetch(
      new URL("../account-config.json", import.meta.url),
      { cache: "no-store" },
    );
    if (!response.ok) throw Error("Account settings could not be loaded.");
    this.config = validateConfig(await response.json());
    if (!this.config) return false;
    const { createClient } = await import("../vendor/supabase.js");
    this.client = createClient(this.config.url, this.config.publishableKey, {
      auth: {
        flowType: "pkce",
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
    const { data, error } = await this.client.auth.getSession();
    if (error) throw error;
    this.session = data.session;
    await this.onSession(this.session, "INITIAL_SESSION");
    this.client.auth.onAuthStateChange((event, session) => {
      this.session = session;
      // Do not await another SDK call inside its auth-state lock.
      queueMicrotask(() => {
        Promise.resolve(this.onSession(session, event)).catch(() =>
          this.onStatus("offline"),
        );
      });
    });
    return true;
  }
  async signUp(email, password) {
    return this.client.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: this.returnURL() },
    });
  }
  async signIn(email, password) {
    return this.client.auth.signInWithPassword({ email, password });
  }
  async signOut() {
    return this.client.auth.signOut({ scope: "local" });
  }
  async resetPassword(email) {
    return this.client.auth.resetPasswordForEmail(email, {
      redirectTo: this.returnURL(),
    });
  }
  async updatePassword(password) {
    return this.client.auth.updateUser({ password });
  }
  returnURL() {
    return new URL(".", location.href).href;
  }
  async request(path, { method = "GET", body, userId } = {}) {
    const session = this.session;
    if (!session || session.user.id !== userId)
      throw Error("The signed-in account changed.");
    // Capture this account's token before awaiting anything. A later sign-in
    // cannot attach another person's identity to an already queued write.
    const response = await fetch(this.config.url + "/rest/v1/" + path, {
      method,
      headers: {
        apikey: this.config.publishableKey,
        Authorization: "Bearer " + session.access_token,
        "Content-Type": "application/json",
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) {
      if (data.code === "40001") throw new ProgressConflict();
      throw Error("Account progress could not be saved. Please try again.");
    }
    return data;
  }
  async read(id) {
    const rows = await this.request(
      "vox_progress?select=data,revision,updated_at&user_id=eq." +
        encodeURIComponent(id),
      { userId: id },
    );
    return rows[0] || null;
  }
  async write(data, revision, id) {
    return this.request("rpc/vox_save_progress", {
      method: "POST",
      body: { progress_data: data, expected_revision: revision },
      userId: id,
    });
  }
}

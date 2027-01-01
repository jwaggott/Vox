import { Accounts, accountKey, metaKey } from "./accounts.js";
import { accountButton, accountScreen } from "./account-ui.js";
import { freshState, restore, STORAGE_KEY } from "./progress.js";
const read = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
};
export class AccountController {
  constructor({ applyState, getState, getView = () => null, setView, render, persist }) {
    Object.assign(this, { applyState, getState, getView, setView, render, persist });
    this.initializing = true;
    this.user = null;
    this.ready = true;
    this.status = "saved";
    this.mode = "login";
    this.message = "";
    this.busy = false;
    this.offerGuest = false;
    this.loadError = false;
    this.generation = 0;
    this.service = new Accounts({
      onSession: (session, event) => this.sessionChanged(session, event),
      onStatus: (s) => this.statusChanged(s),
      onSynced: (data, rev) => this.synced(data, rev),
    });
    window.addEventListener("online", () => this.service.sync.retry());
  }
  get key() {
    return this.user ? accountKey(this.user.id) : STORAGE_KEY;
  }
  get locked() {
    return Boolean(
      this.user &&
        (!this.ready || this.offerGuest || this.status === "conflict"),
    );
  }
  badge() {
    return accountButton(this.user, this.status, this.initializing || this.service.enabled);
  }
  page() {
    return accountScreen({
      enabled: this.service.enabled,
      initializing: this.initializing,
      user: this.user,
      mode: this.mode,
      message: this.message,
      busy: this.busy,
      status: this.status,
      offerGuest: this.offerGuest,
      loadError: this.loadError,
    });
  }
  async init() {
    try {
      await this.service.init();
    } catch {
      this.message =
        "Accounts are unavailable right now. Your guest progress is still available.";
    } finally {
      this.initializing = false;
      if (this.getView() === "account") this.render(false);
      else if (typeof document !== "undefined") {
        const badge = document.querySelector('[data-nav="account"]');
        if (badge) badge.outerHTML = this.badge();
      }
    }
  }
  statusChanged(status) {
    this.status = status;
    const label = document.getElementById("sync-label");
    if (label)
      label.textContent =
        "· " +
        ({
          saved: "Synced",
          saving: "Saving…",
          offline: "Saved on this device",
          loading: "Loading…",
          conflict: "Sync needs attention",
        }[status] || "");
    const message = document.getElementById("account-message");
    if (message && this.user && !this.busy && !this.message)
      message.textContent =
        {
          saved: "Your progress is saved to your account.",
          saving: "Saving your latest progress…",
          offline:
            "Your changes are saved on this device. Reconnect to sync them.",
          loading: "Loading your account progress…",
        }[status] || "";
    if (status === "conflict") {
      this.message =
        "There is newer progress on another device. Your local copy is preserved.";
      this.setView("account");
      this.render(false);
    }
  }
  writeMeta(value) {
    try {
      localStorage.setItem(metaKey(this.user.id), JSON.stringify(value));
    } catch {
      this.statusChanged("offline");
    }
  }
  synced(data, revision) {
    if (!this.user) return;
    const cached = read(this.key);
    this.writeMeta({
      revision,
      pending: JSON.stringify(cached) !== JSON.stringify(data),
    });
  }
  changed(data) {
    if (!this.user || !this.ready || this.locked) return;
    this.writeMeta({ revision: this.service.sync.revision, pending: true });
    this.service.sync.enqueue(data);
  }
  async sessionChanged(session, event) {
    if (event === "PASSWORD_RECOVERY") {
      this.mode = "reset";
      this.setView("account");
    }
    const user = session?.user;
    if (user?.id === this.user?.id) {
      if (event === "PASSWORD_RECOVERY") this.render();
      return;
    }
    if (!user) {
      this.generation++;
      this.service.sync.close();
      this.user = null;
      this.ready = true;
      this.offerGuest = false;
      this.loadError = false;
      this.message = "";
      this.applyState(restore(read(STORAGE_KEY)), false);
      this.setView("learn");
      this.render();
      return;
    }
    this.user = user;
    await this.load();
  }
  async load() {
    const generation = ++this.generation,
      cached = read(this.key),
      meta = read(metaKey(this.user.id));
    this.ready = false;
    this.loadError = false;
    this.offerGuest = false;
    this.message = "";
    this.setView("account");
    this.applyState(restore(cached), false);
    this.render(false);
    try {
      const row = await this.service.sync.open(this.user.id);
      if (row.cancelled || generation !== this.generation) return;
      this.ready = true;
      if (cached && meta?.pending) {
        this.applyState(restore(cached), false);
        if ((meta.revision || 0) !== row.revision) {
          this.service.sync.conflict = true;
          this.statusChanged("conflict");
          return;
        }
        this.service.sync.enqueue(this.getState());
      } else if (row.data) {
        this.applyState(restore(row.data), true);
        this.writeMeta({ revision: row.revision, pending: false });
      } else {
        const guest = restore(read(STORAGE_KEY));
        this.applyState(
          { ...freshState(), from: guest.from, to: guest.to },
          true,
        );
        this.offerGuest = Boolean(
          guest.session ||
            Object.values(guest.activity).some((d) => d.correct > 0) ||
            Object.values(guest.courses).some(
              (c) => Object.keys(c.completed).length,
            ),
        );
        if (!this.offerGuest) this.persist();
      }
      this.setView(
        this.offerGuest || this.mode === "reset" ? "account" : "learn",
      );
      this.render();
    } catch {
      if (generation !== this.generation) return;
      this.loadError = true;
      if (cached && meta) {
        this.ready = true;
        this.service.sync.revision = meta.revision || 0;
        this.service.sync.paused = true;
        if (meta.pending)
          this.service.sync.pending = structuredClone(this.getState());
        this.status = "offline";
        this.message =
          "Your saved copy is available on this device. Reconnect before using another device.";
      } else {
        this.ready = false;
        this.message =
          "Your account progress could not load. Retry or sign out to continue as a guest.";
      }
      this.setView("account");
      this.render(false);
    }
  }
  async submit(form) {
    if (this.busy || !this.service.enabled || !form.reportValidity()) return;
    const data = new FormData(form),
      email = String(data.get("email") || "").trim(),
      password = String(data.get("password") || ""),
      mode = form.dataset.mode;
    this.busy = true;
    this.message = "";
    this.render(false);
    try {
      const result =
        mode === "signup"
          ? await this.service.signUp(email, password)
          : mode === "forgot"
            ? await this.service.resetPassword(email)
            : mode === "reset"
              ? await this.service.updatePassword(password)
              : await this.service.signIn(email, password);
      if (result.error) throw result.error;
      if (mode === "forgot")
        this.message =
          "If that account exists, check your email for a password-reset link.";
      else if (mode === "signup" && !result.data.session)
        this.message =
          "Check your email to confirm your account, then sign in.";
      else if (mode === "reset") {
        this.mode = "login";
        this.message = "Your password has been updated.";
      } else if (result.data.session)
        await this.sessionChanged(result.data.session, "SIGNED_IN");
    } catch (error) {
      this.message =
        mode === "login"
          ? error.code === "email_not_confirmed"
            ? "Confirm your email before signing in."
            : "We couldn’t sign you in. Check your email and password, then try again."
          : "This request could not be completed. Please try again later.";
    } finally {
      this.busy = false;
      this.render(false);
    }
  }
  setMode(mode) {
    if (!["login", "signup", "forgot"].includes(mode)) return;
    this.mode = mode;
    this.message = "";
    this.setView("account");
    this.render();
  }
  downloadLocal() {
    const blob = new Blob([JSON.stringify(this.getState(), null, 2)], {
        type: "application/json",
      }),
      url = URL.createObjectURL(blob),
      a = document.createElement("a");
    a.href = url;
    a.download = "vox-device-progress.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  async action(name) {
    if (name === "download-local") {
      this.downloadLocal();
      return;
    }
    if (!this.service.enabled) return;
    if (name === "retry-sync") {
      this.message = "";
      await this.service.sync.retry();
      this.render(false);
      return;
    }
    if (name === "reload-cloud") {
      await this.load();
      return;
    }
    if (name === "use-cloud") {
      if (
        !confirm(
          "Replace this device’s progress with your cloud copy? Download this device’s copy first if you want to keep it.",
        )
      )
        return;
      try {
        const row = await this.service.sync.open(this.user.id);
        if (row.cancelled) return;
        this.applyState(restore(row.data), true);
        this.ready = true;
        this.offerGuest = false;
        this.message = "Your cloud progress is loaded.";
        this.writeMeta({ revision: row.revision, pending: false });
        this.render();
      } catch {
        this.service.sync.conflict = true;
        this.statusChanged("conflict");
        this.message =
          "Could not load cloud progress. Your local copy is unchanged.";
        this.render(false);
      }
      return;
    }
    if (name === "import-guest" || name === "fresh-account") {
      if (!this.user || !this.offerGuest || !this.ready) return;
      const guest = restore(read(STORAGE_KEY));
      this.offerGuest = false;
      this.applyState(
        name === "import-guest"
          ? guest
          : { ...freshState(), from: guest.from, to: guest.to },
        true,
      );
      this.persist();
      this.setView("learn");
      this.render();
      return;
    }
    if (name === "send-password-reset") {
      const result = await this.service.resetPassword(this.user.email);
      this.message = result.error
        ? "A reset email could not be sent. Try again later."
        : "Check your email for a password-reset link.";
      this.render(false);
      return;
    }
    if (name === "sign-out") {
      this.busy = true;
      const result = await this.service.signOut();
      this.busy = false;
      if (result.error) {
        this.message = "Could not sign out. Try again.";
        this.render(false);
      } else await this.sessionChanged(null, "SIGNED_OUT");
    }
  }
}

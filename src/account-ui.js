const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
export function accountButton(user, status, enabled = true) {
  const label = user ? "Your account" : enabled ? "Sign in" : "Save progress";
  const state = user
    ? {
        saved: "Synced",
        saving: "Saving…",
        offline: "Saved on this device",
        loading: "Loading…",
        conflict: "Sync needs attention",
      }[status] || ""
    : "";
  return `<button class="secondary account-button" data-nav="account">${label}${state ? ` <small id="sync-label">· ${escape(state)}</small>` : ""}</button>`;
}
export function accountScreen({
  enabled,
  initializing = false,
  user,
  mode = "login",
  message = "",
  busy = false,
  status = "saved",
  offerGuest = false,
  loadError = false,
}) {
  const e = escape;
  if (initializing) return '<section class="intro-card account-panel"><h1>Your Vox account</h1><p role="status">Getting sign-in ready…</p><button class="secondary" data-nav="learn">Continue learning</button></section>';
  if (!enabled)
    return '<section class="intro-card account-panel"><h1>Save your progress</h1><p>Accounts aren’t available yet. Your progress stays in this browser. Download a backup to keep a copy or move it to another device.</p><div class="backup-actions"><button class="primary" data-action="backup">Download progress backup</button><button class="secondary" data-action="restore-progress">Restore backup</button></div><input id="progress-file" type="file" accept="application/json,.json" hidden><p id="restore-status" role="status"></p><button class="back-button" data-nav="learn">Continue learning</button></section>';
  if (user && mode !== "reset")
    return `<section class="intro-card account-panel"><h1>Your account</h1><p>${e(user.email)}</p><p id="account-message" role="status">${e(message || { saved: "Your progress is saved to your account.", saving: "Saving your latest progress…", offline: "Your changes are saved on this device. Reconnect to sync them.", loading: "Loading your account progress…", conflict: "There is newer progress on another device. Your local copy is preserved." }[status] || "")}</p>${loadError ? '<button class="primary" data-action="reload-cloud">Retry loading progress</button>' : ""}${offerGuest ? '<div class="account-import"><h2>Bring your guest progress?</h2><p>This account has no saved progress yet. You can copy this browser’s guest lessons into your account, or start fresh. Other accounts are not included.</p><button class="primary" data-action="import-guest">Use my guest progress</button><button class="secondary" data-action="fresh-account">Start fresh</button></div>' : ""}${status === "conflict" ? '<div class="account-conflict"><h2>Choose which progress to keep</h2><p>Download this device’s copy before replacing it. Choosing the cloud copy keeps what was saved by your other device.</p><button class="secondary" data-action="download-local">Download this device’s copy</button><button class="primary" data-action="use-cloud">Use cloud progress</button></div>' : ""}${status === "offline" ? '<button class="primary" data-action="retry-sync">Retry sync</button>' : ""}<div class="account-actions"><button class="secondary" data-action="send-password-reset">Reset password by email</button><button class="secondary" data-action="sign-out" ${busy ? "disabled" : ""}>Sign out</button></div><p class="small">Use the same account and app address on your phone and computer. Your guest progress stays separate.</p></section>`;
  const reset = mode === "reset",
    forgot = mode === "forgot",
    signup = mode === "signup";
  return `<section class="intro-card account-panel"><h1>${reset ? "Set a new password" : forgot ? "Reset your password" : signup ? "Create your Vox account" : "Welcome back"}</h1><p>${reset ? "Choose a new password to finish recovery." : forgot ? "We’ll email a reset link if the account exists." : "Keep your lessons, streak and games with you on any device."}</p><form id="account-form" data-mode="${mode}">${!reset ? '<label for="account-email">Email</label><input id="account-email" name="email" type="email" autocomplete="email" maxlength="254" required>' : ""}${!forgot ? `<label for="account-password">Password${signup || reset ? " · at least 10 characters" : ""}</label><input id="account-password" name="password" type="password" autocomplete="${signup || reset ? "new-password" : "current-password"}" ${signup || reset ? 'minlength="10"' : ""} maxlength="128" required>` : ""}<p id="account-message" role="status">${e(message)}</p><button class="primary" ${busy ? "disabled" : ""}>${busy ? "Please wait…" : reset ? "Save password" : forgot ? "Email reset link" : signup ? "Create account" : "Sign in"}</button></form>${!reset ? `<div class="account-links"><button class="back-button" data-auth-mode="${signup || forgot ? "login" : "signup"}">${signup || forgot ? "Back to sign in" : "Create an account"}</button>${!forgot && !signup ? '<button class="back-button" data-auth-mode="forgot">Forgot password?</button>' : ""}</div>` : ""}<button class="back-button" data-nav="learn">Continue as a guest</button></section>`;
}

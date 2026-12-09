// Recovery uses an isolated, memory-only client; ordinary admin sessions are untouched.
export async function openPasswordRecovery(auth, href, clearUrl = () => {}) {
  const url = new URL(href);
  const params = new URLSearchParams(url.hash.slice(1));
  if (url.searchParams.has("error") || params.has("error")
      || params.get("type") !== "recovery"
      || !params.get("access_token") || !params.get("refresh_token")) {
    throw new Error("This recovery link is invalid or expired. Request a new link.");
  }
  let subscription;
  let timer;
  let rejectEvent;
  let userId;
  try {
    // Subscribe before initialize, including when SDK URL processing finishes quickly.
    // Never await Auth calls inside this callback (the SDK may hold its auth lock).
    const recoveryEvent = new Promise((resolve, reject) => {
      rejectEvent = reject;
      const { data } = auth.onAuthStateChange((event, session) => {
        if (event === "PASSWORD_RECOVERY" && session?.user?.id) resolve(session.user.id);
        else if (event === "SIGNED_IN" || event === "SIGNED_OUT") reject(new Error("A recovery session is required."));
        // INITIAL_SESSION does not establish recovery, even for an administrator.
      });
      subscription = data.subscription;
    });
    // Initialization can fail before the event is consumed; keep rejection handled.
    recoveryEvent.catch(() => {});
    const initialized = await auth.initialize();
    if (initialized.error) throw new Error("Invalid recovery link.");
    timer = setTimeout(() => rejectEvent(new Error("Recovery session was not established.")), 5000);
    userId = await recoveryEvent;
    const current = await auth.getSession();
    const verified = await auth.getUser();
    const claims = await auth.getClaims();
    const methods = claims.data?.claims?.amr ?? [];
    if (current.error || current.data?.session?.user?.id !== userId
        || verified.error || verified.data?.user?.id !== userId
        || verified.data.user.app_metadata?.role !== "admin" || claims.error
        || claims.data?.claims?.sub !== userId
        || !methods.some(item => ["otp", "recovery"].includes(item.method))) {
      throw new Error("A valid administrator recovery session is required.");
    }
  } catch {
    await auth.signOut({ scope: "local" }).catch(() => {});
    throw new Error("This recovery link is invalid, expired, or not for an administrator. Request a new link.");
  } finally {
    clearTimeout(timer);
    subscription?.unsubscribe();
    // SDK URL processing must finish before removing the callback credentials.
    clearUrl();
  }
  let ready = true;
  let saved = false;
  return {
    async dispose() {
      ready = false;
      await auth.signOut({ scope: "local" });
    },
    async save(password, confirmation) {
      if (!ready) throw new Error("Request a new recovery link.");
      if (!saved) {
        if (password.length < 12) throw new Error("Use at least 12 characters.");
        if (password !== confirmation) throw new Error("Passwords do not match.");
        const verified = await auth.getUser();
        if (verified.error || verified.data?.user?.id !== userId
            || verified.data.user.app_metadata?.role !== "admin") {
          await this.dispose();
          throw new Error("A valid administrator recovery session is required.");
        }
        const result = await auth.updateUser({ password });
        if (result.error) throw new Error("Password could not be saved. Check the password requirements or request a new link.");
        saved = true;
      }
      const result = await auth.signOut({ scope: "local" });
      if (result.error) throw new Error("Password saved, but sign-out failed. Retry to finish signing out.");
      ready = false;
    },
  };
}

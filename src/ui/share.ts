export type ShareOutcome = "shared" | "copied" | "cancelled" | "manual";

/** What the share flow needs from the browser; injected so tests can fake every failure. */
export type ShareEnv = {
  /** System share sheet, only offered on touch devices. */
  share?: (text: string) => Promise<void>;
  /** Async Clipboard API; may be missing or reject (permission, in-app browsers). */
  writeClipboard?: (text: string) => Promise<void>;
  /** Legacy execCommand("copy") on a selected textarea; returns false when the browser refuses. */
  legacyCopy: (text: string) => boolean;
};

/**
 * R-33: share sheet → clipboard → legacy copy → "manual" (the caller shows the text to copy by hand).
 * Never fails silently: every path ends in an outcome the caller reports to the player.
 */
export async function shareOrCopy(text: string, env: ShareEnv): Promise<ShareOutcome> {
  if (env.share) {
    try {
      await env.share(text);
      return "shared";
    } catch (e) {
      if (e instanceof Error && e.name === "AbortError") return "cancelled";
      // any other failure: fall through to copying
    }
  }
  if (env.writeClipboard) {
    try {
      await env.writeClipboard(text);
      return "copied";
    } catch {
      /* blocked: try the legacy route */
    }
  }
  try {
    if (env.legacyCopy(text)) return "copied";
  } catch {
    /* ignore */
  }
  return "manual";
}

/** The real browser environment. `host` must be inside the open modal dialog so the textarea can take focus. */
export function browserShareEnv(host: HTMLElement): ShareEnv {
  const canShare = typeof navigator.share === "function" && matchMedia("(pointer: coarse)").matches;
  return {
    share: canShare ? (text) => navigator.share({ text }) : undefined,
    writeClipboard: navigator.clipboard?.writeText ? (text) => navigator.clipboard.writeText(text) : undefined,
    legacyCopy: (text) => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
      host.append(ta);
      ta.select();
      try {
        return document.execCommand("copy");
      } finally {
        ta.remove();
      }
    },
  };
}

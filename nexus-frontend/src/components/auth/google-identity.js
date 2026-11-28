// Loads Google Identity Services once and routes credentials to the current handler.
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";

const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
let loader = null;
let initialized = false;
let currentCallback = null;

export function setGoogleCallback(fn) {
  currentCallback = fn;
}

export function loadGoogleIdentity() {
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const done = () => {
        const google = window.google;
        if (!google?.accounts?.id) {
          reject(new Error("Google Identity Services unavailable"));
          return;
        }
        if (!initialized) {
          google.accounts.id.initialize({
            client_id: GOOGLE_CLIENT_ID,
            callback: (response) => currentCallback?.(response.credential),
            ux_mode: "popup",
            auto_select: false,
            cancel_on_tap_outside: true,
            context: "signin",
          });
          initialized = true;
        }
        resolve(google);
      };
      if (window.google?.accounts?.id) {
        done();
        return;
      }
      const script = document.createElement("script");
      script.src = SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = done;
      script.onerror = () => {
        loader = null; // allow a retry on next mount
        reject(new Error("Failed to load Google Identity Services"));
      };
      document.head.appendChild(script);
    });
  }
  return loader;
}

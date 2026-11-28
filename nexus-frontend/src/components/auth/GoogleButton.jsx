import { useEffect, useRef, useState } from "react";
import { GOOGLE_CLIENT_ID, loadGoogleIdentity, setGoogleCallback } from "./google-identity";
import "./google-button.css";

const LABELS = {
  signin_with: "Sign in with Google",
  signup_with: "Sign up with Google",
  continue_with: "Continue with Google",
};

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/**
 * "Sign in with Google" styled like the rest of the app.
 *
 * Google's official button lives in a cross-origin iframe we can't style, so we
 * render our own button and lay Google's real (invisible) button on top of it.
 * Clicks still go through Google's button, so the secure popup flow is unchanged.
 * Renders nothing when VITE_GOOGLE_CLIENT_ID isn't configured.
 */
export default function GoogleButton({ text = "continue_with", onCredential, disabled = false }) {
  const slotRef = useRef(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  // Keep the latest handler without re-initialising Google's client.
  useEffect(() => {
    setGoogleCallback(onCredential);
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return undefined;
    let cancelled = false;
    loadGoogleIdentity()
      .then((google) => {
        if (cancelled || !slotRef.current) return;
        const width = Math.max(200, Math.min(400, Math.round(slotRef.current.offsetWidth)));
        slotRef.current.innerHTML = "";
        google.accounts.id.renderButton(slotRef.current, {
          type: "standard",
          size: "large",
          text,
          width,
          locale: "en", // otherwise Google uses the browser/account language
        });
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [text]);

  if (!GOOGLE_CLIENT_ID) return null;

  const inactive = disabled || status !== "ready";

  return (
    <div className="google-btn">
      <div className={`google-btn__frame${inactive ? " is-inactive" : ""}`}>
        {/* Visible, on-brand button (decorative: the real control is Google's button on top). */}
        <span className="btn btn--secondary btn--block google-btn__face" aria-hidden="true">
          {status === "loading" ? <span className="spinner" /> : <GoogleLogo />}
          {LABELS[text] || LABELS.continue_with}
        </span>
        <div ref={slotRef} className="google-btn__overlay" />
      </div>
      {status === "error" && (
        <p className="google-btn__error">Google sign-in couldn&apos;t load. Check your connection or use email below.</p>
      )}
    </div>
  );
}

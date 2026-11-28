import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-hot-toast";
import { API_URL } from "../api/axios";
import "./ServerWakeup.css";

// The API runs on Render's free plan, which sleeps after 15 minutes idle.
// The first request can take ~50s while it boots, so we ping /api/health/
// on load and explain the delay instead of showing a frozen page.
const SHOW_AFTER_MS = 2500;
const RETRY_EVERY_MS = 4000;
const GIVE_UP_AFTER_MS = 120000;
const REQUEST_TIMEOUT_MS = 30000;

async function ping() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_URL}health/`, { signal: controller.signal, cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export default function ServerWakeup() {
  // "checking" -> (slow) "waking" -> "ready" | "failed"
  const [status, setStatus] = useState("checking");
  const [elapsed, setElapsed] = useState(0);
  const runId = useRef(0);

  const wake = useCallback(async () => {
    const id = ++runId.current;
    const started = Date.now();
    const slowTimer = setTimeout(() => {
      if (runId.current === id) setStatus((s) => (s === "checking" ? "waking" : s));
    }, SHOW_AFTER_MS);
    const tick = setInterval(() => {
      if (runId.current === id) setElapsed(Math.round((Date.now() - started) / 1000));
    }, 1000);

    let wasSlow = false;
    try {
      while (runId.current === id) {
        if (await ping()) {
          wasSlow = Date.now() - started > SHOW_AFTER_MS;
          if (runId.current === id) setStatus("ready");
          return;
        }
        if (Date.now() - started > GIVE_UP_AFTER_MS) {
          if (runId.current === id) setStatus("failed");
          return;
        }
        await new Promise((r) => setTimeout(r, RETRY_EVERY_MS));
      }
    } finally {
      clearTimeout(slowTimer);
      clearInterval(tick);
      if (wasSlow) toast.success("Server is awake. You're good to go!");
    }
  }, []);

  useEffect(() => {
    wake();
    return () => {
      runId.current += 1; // cancel the loop on unmount
    };
  }, [wake]);

  const retry = () => {
    setStatus("waking");
    setElapsed(0);
    wake();
  };

  if (status === "checking" || status === "ready") return null;

  return (
    <div className="server-wakeup" role="status" aria-live="polite">
      {status === "waking" ? (
        <>
          <span className="server-wakeup__spinner" aria-hidden="true" />
          <span>
            <strong>Waking up the server</strong>, this can take ~50s on the free plan
            {elapsed > 0 && <span className="server-wakeup__elapsed"> · {elapsed}s</span>}
          </span>
        </>
      ) : (
        <>
          <span>The server isn't responding right now.</span>
          <button type="button" className="server-wakeup__retry" onClick={retry}>
            Try again
          </button>
        </>
      )}
    </div>
  );
}

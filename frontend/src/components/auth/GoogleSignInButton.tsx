import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { Loader2 } from "lucide-react";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: Record<string, unknown>) => void;
          renderButton: (
            parent: HTMLElement,
            config: Record<string, unknown>
          ) => void;
          prompt: () => void;
        };
      };
    };
  }
}

type Props = {
  /** Called with Google ID token after user picks account */
  onCredential: (idToken: string) => void | Promise<void>;
  /** text on GIS button */
  text?: "signin_with" | "signup_with" | "continue_with";
  className?: string;
};

let gisScriptPromise: Promise<void> | null = null;

function loadGisScript() {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisScriptPromise) return gisScriptPromise;
  gisScriptPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve());
      // already loaded
      if (window.google?.accounts?.id) resolve();
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Sign-In"));
    document.head.appendChild(script);
  });
  return gisScriptPromise;
}

/**
 * Renders Google Identity Services button.
 * Requires GOOGLE_CLIENT_ID on backend (GET /auth/google-client-id).
 */
export default function GoogleSignInButton({
  onCredential,
  text = "continue_with",
  className = "",
}: Props) {
  const btnRef = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [missing, setMissing] = useState(false);
  const callbackRef = useRef(onCredential);
  callbackRef.current = onCredential;

  useEffect(() => {
    let cancelled = false;

    (async () => {
      try {
        const { data } = await api.get("/auth/google-client-id");
        const clientId = data?.clientId as string | null;
        if (!clientId) {
          if (!cancelled) setMissing(true);
          return;
        }
        await loadGisScript();
        if (cancelled || !btnRef.current || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: async (response: { credential?: string }) => {
            if (!response.credential) {
              toast.error("Google sign-in failed");
              return;
            }
            try {
              await callbackRef.current(response.credential);
            } catch {
              /* parent handles toast */
            }
          },
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        btnRef.current.innerHTML = "";
        window.google.accounts.id.renderButton(btnRef.current, {
          type: "standard",
          theme: "outline",
          size: "large",
          width: "360",
          text,
          shape: "pill",
          logo_alignment: "left",
        });
        if (!cancelled) setReady(true);
      } catch {
        if (!cancelled) setMissing(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [text]);

  if (missing) {
    return (
      <p className={`text-center text-[11px] text-white/40 ${className}`}>
        Google Sign-In not configured (set GOOGLE_CLIENT_ID on API).
      </p>
    );
  }

  return (
    <div className={`flex flex-col items-center gap-2 ${className}`}>
      {!ready && (
        <div className="flex h-10 items-center gap-2 text-xs text-white/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading Google…
        </div>
      )}
      <div ref={btnRef} className={ready ? "min-h-10" : "min-h-0 overflow-hidden opacity-0 h-0"} />
    </div>
  );
}

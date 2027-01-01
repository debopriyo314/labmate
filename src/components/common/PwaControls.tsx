import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";

interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

export default function PwaControls() {
  const [installed, setInstalled] = useState(isStandalone);
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [help, setHelp] = useState(false);
  const [waiting, setWaiting] = useState<ServiceWorker | null>(null);
  const [updating, setUpdating] = useState(false);
  const requestedUpdate = useRef(false);

  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone)");
    const onDisplay = () => setInstalled(isStandalone());
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setPrompt(event as InstallPrompt);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
      setHelp(false);
    };
    media.addEventListener("change", onDisplay);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      media.removeEventListener("change", onDisplay);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  useEffect(() => {
    if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
    let active = true;
    let registration: ServiceWorkerRegistration | undefined;
    const removeListeners: (() => void)[] = [];
    const checkWaiting = () => {
      if (active && registration?.waiting && navigator.serviceWorker.controller) {
        setWaiting(registration.waiting);
      }
    };
    const onController = () => {
      if (requestedUpdate.current) {
        window.location.reload();
      } else if (active) {
        setWaiting(null);
      }
    };
    const onFocus = () => {
      void registration?.update().catch(() => {});
    };
    navigator.serviceWorker.addEventListener("controllerchange", onController);
    window.addEventListener("focus", onFocus);
    void navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        if (!active) return;
        registration = reg;
        checkWaiting();
        const watch = () => {
          const worker = reg.installing;
          if (!worker) return;
          worker.addEventListener("statechange", checkWaiting);
          removeListeners.push(() => worker.removeEventListener("statechange", checkWaiting));
        };
        reg.addEventListener("updatefound", watch);
        removeListeners.push(() => reg.removeEventListener("updatefound", watch));
        watch();
      })
      .catch((error: unknown) => console.warn("LabMate offline setup unavailable:", error));
    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener("controllerchange", onController);
      window.removeEventListener("focus", onFocus);
      removeListeners.forEach((remove) => remove());
    };
  }, []);

  async function install() {
    if (!prompt) {
      setHelp((open) => !open);
      return;
    }
    try {
      await prompt.prompt();
      const choice = await prompt.userChoice;
      if (choice.outcome === "accepted") setInstalled(true);
    } catch {
      setHelp(true);
    } finally {
      setPrompt(null);
    }
  }

  function update() {
    if (!waiting) return;
    requestedUpdate.current = true;
    setUpdating(true);
    waiting.postMessage({ type: "SKIP_WAITING" });
  }

  if (installed && !waiting) return null;
  return (
    <div className="relative flex max-w-[57vw] flex-wrap items-center justify-end gap-2 lg:max-w-none">
      {!installed && (
        <button type="button" onClick={() => void install()} aria-expanded={help}
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2">
          <Download size={17} aria-hidden="true" /> Install LabMate
        </button>
      )}
      {waiting && (
        <button type="button" onClick={update} disabled={updating}
          className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700 disabled:opacity-60">
          {updating ? "Updating…" : "Update app"}
        </button>
      )}
      {help && !installed && (
        <div className="absolute right-0 top-full z-50 mt-2 w-64 max-w-[85vw] rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-lg">
          <p className="font-semibold text-slate-900">Install from your browser</p>
          <p className="mt-2">On Android or desktop, open the browser menu and look for Install app or Add to Home screen. On iPhone or iPad, use Safari's Share menu and Add to Home Screen.</p>
          <button type="button" onClick={() => setHelp(false)} className="mt-3 font-medium text-blue-600">Close</button>
        </div>
      )}
    </div>
  );
}


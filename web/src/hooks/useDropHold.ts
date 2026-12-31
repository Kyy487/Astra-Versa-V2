import { useCallback, useEffect, useRef, useState } from "react";
import { useDroneStore } from "../store/droneStore";
import { useToast } from "../components/ui/Toast";
import type { DropRecord } from "../types";

const HOLD_DURATION_MS = 1500;

export interface UseDropHoldOptions {
  enableSpaceShortcut?: boolean;
  blockShortcut?: boolean;
}

export function useDropHold(options: UseDropHoldOptions = {}) {
  const { enableSpaceShortcut = true, blockShortcut = false } = options;
  const status = useDroneStore((state) => state.status);
  const backendOnline = useDroneStore((state) => state.backendOnline);
  const client = useDroneStore((state) => state.client);
  const send = useDroneStore((state) => state.send);
  const { push: toast } = useToast();

  const [dropBusy, setDropBusy] = useState(false);
  const [dropHold, setDropHold] = useState(0);

  const busyRef = useRef(false);
  const holdTimerRef = useRef<number | null>(null);
  const holdStartRef = useRef(0);
  const triggeredRef = useRef(false);

  const seed = status?.seed ?? null;
  const seedRemaining = seed?.remaining ?? null;
  const canDrop = !dropBusy && Boolean(client) && backendOnline && (seedRemaining ?? 0) > 0;
  const dropDisabledReason = !client || !backendOnline
    ? "Backend/MQTT offline: kontrol drop benih terkunci"
    : (seedRemaining ?? 0) <= 0
      ? "Stok benih kosong: isi benih terlebih dahulu"
      : dropBusy
        ? "Perintah drop sedang dikirim"
        : "";

  const cancelDropHold = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    holdStartRef.current = 0;
    triggeredRef.current = false;
    setDropHold(0);
  }, []);

  const executeDrop = useCallback(async () => {
    if (busyRef.current) return;
    if (!client || !backendOnline || (seedRemaining ?? 0) <= 0) return;
    busyRef.current = true;
    setDropBusy(true);
    try {
      await send<DropRecord>("drop");
      toast("Perintah drop benih berhasil dikirim.", "ok");
    } catch (err) {
      toast(err instanceof Error ? err.message : String(err), "error");
    } finally {
      busyRef.current = false;
      setDropBusy(false);
    }
  }, [client, backendOnline, seedRemaining, send, toast]);

  const startDropHold = useCallback(() => {
    if (!canDrop || holdTimerRef.current !== null) return;
    triggeredRef.current = false;
    holdStartRef.current = performance.now();
    setDropHold(0.01);
    holdTimerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - holdStartRef.current;
      const progress = Math.min(1, elapsed / HOLD_DURATION_MS);
      setDropHold(progress);
      if (progress >= 1 && !triggeredRef.current) {
        triggeredRef.current = true;
        cancelDropHold();
        void executeDrop();
      }
    }, 25);
  }, [canDrop, cancelDropHold, executeDrop]);

  useEffect(() => {
    if (!canDrop) cancelDropHold();
  }, [canDrop, cancelDropHold]);

  useEffect(() => () => {
    if (holdTimerRef.current !== null) {
      window.clearInterval(holdTimerRef.current);
    }
  }, []);

  useEffect(() => {
    if (!enableSpaceShortcut) return;

    const isInteractiveTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (!el) return false;
      return Boolean(
        el.closest(
          "input,textarea,select,button,a,[contenteditable='true'],[role='button'],[role='link'],[role='tab'],[role='dialog'],.leaflet-container,.leaflet-control",
        ),
      );
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.key !== " ") return;
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (blockShortcut) return;
      if (isInteractiveTarget(event.target)) return;
      if (!canDrop) return;
      event.preventDefault();
      startDropHold();
    };

    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code !== "Space" && event.key !== " ") return;
      cancelDropHold();
    };

    const onBlur = () => cancelDropHold();

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    document.addEventListener("visibilitychange", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
      document.removeEventListener("visibilitychange", onBlur);
    };
  }, [enableSpaceShortcut, blockShortcut, canDrop, startDropHold, cancelDropHold]);

  return {
    dropBusy,
    dropHold,
    canDrop,
    dropDisabledReason,
    startDropHold,
    cancelDropHold,
  };
}

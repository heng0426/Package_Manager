import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/tauri";
import type { QueueState } from "../types";

const EMPTY_QUEUE: QueueState = {
  mode: "sequential",
  isRunning: false,
  isPaused: false,
  currentIndex: null,
  items: [],
};

export function useQueue(
  onItemFinished: () => void,
  onNotify: (text: string, tone?: "info" | "success" | "error") => void,
) {
  const [queue, setQueue] = useState<QueueState>(EMPTY_QUEUE);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    void api.getQueueState().then(setQueue).catch(() => {});

    const unlisteners: Array<() => void> = [];
    void api.onQueueUpdate((st) => setQueue(st)).then((fn) => unlisteners.push(fn));
    void api
      .onQueueItemFinished(() => {
        onItemFinished();
      })
      .then((fn) => unlisteners.push(fn));
    void api
      .onQueueCompleted(() => {
        onItemFinished();
        onNotify("安装队列已执行完毕", "success");
      })
      .then((fn) => unlisteners.push(fn));

    return () => {
      for (const fn of unlisteners) fn();
    };
  }, [onItemFinished, onNotify]);

  const start = useCallback(
    async (
      packageIds: string[],
      mode: "sequential" | "parallel",
      useSilentArgs: boolean,
    ) => {
      if (packageIds.length === 0) return;
      try {
        const st = await api.startQueue(packageIds, mode, useSilentArgs);
        setQueue(st);
        setDrawerOpen(true);
      } catch (e) {
        onNotify(String(e), "error");
      }
    },
    [onNotify],
  );

  const pause = useCallback(() => void api.pauseQueue(), []);
  const resume = useCallback(() => void api.resumeQueue(), []);
  const skip = useCallback(() => void api.skipQueueItem(), []);
  const cancel = useCallback(() => void api.cancelQueue(), []);
  const clear = useCallback(async () => {
    try {
      await api.clearQueue();
    } catch (e) {
      onNotify(String(e), "error");
    }
  }, [onNotify]);

  return {
    queue,
    drawerOpen,
    setDrawerOpen,
    start,
    pause,
    resume,
    skip,
    cancel,
    clear,
  };
}

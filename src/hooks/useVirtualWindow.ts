import { useEffect, useState, type RefObject } from "react";

interface VirtualWindowOptions {
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  contentRef: RefObject<HTMLDivElement | null>;
  totalRows: number;
  rowHeight: number;
  overscan?: number;
  enabled?: boolean;
}

interface VirtualWindowResult {
  startRow: number;
  endRow: number;
  topPadding: number;
  bottomPadding: number;
}

const MIN_VIRTUAL_ROWS = 24;

export function useVirtualWindow({
  scrollContainerRef,
  contentRef,
  totalRows,
  rowHeight,
  overscan = 3,
  enabled = true,
}: VirtualWindowOptions): VirtualWindowResult {
  const active = enabled && totalRows > MIN_VIRTUAL_ROWS && rowHeight > 0;

  const computeRange = (): [number, number] => {
    if (!active) return [0, totalRows];
    const scroller = scrollContainerRef.current;
    const scrollTop = scroller?.scrollTop ?? 0;
    const viewportHeight = scroller?.clientHeight || 720;
    const offsetTop = contentRef.current?.offsetTop ?? 0;
    const visibleTop = Math.max(0, scrollTop - offsetTop);
    const start = Math.max(0, Math.floor(visibleTop / rowHeight) - overscan);
    const end = Math.min(
      totalRows,
      Math.ceil((visibleTop + viewportHeight) / rowHeight) + overscan,
    );
    return [start, end];
  };

  const [range, setRange] = useState<[number, number]>(computeRange);

  useEffect(() => {
    const sync = () => {
      const [nextStart, nextEnd] = computeRange();
      setRange((prev) =>
        prev[0] === nextStart && prev[1] === nextEnd
          ? prev
          : [nextStart, nextEnd],
      );
    };

    sync();

    if (!active) return;
    const scroller = scrollContainerRef.current;
    if (!scroller) return;

    let rafId = 0;
    const scheduleSync = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        sync();
      });
    };

    scroller.addEventListener("scroll", scheduleSync, { passive: true });
    const ro = new ResizeObserver(scheduleSync);
    ro.observe(scroller);

    return () => {
      scroller.removeEventListener("scroll", scheduleSync);
      ro.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [active, totalRows, rowHeight, overscan, scrollContainerRef, contentRef]);

  const startRow = active ? Math.min(range[0], totalRows) : 0;
  const endRow = active ? Math.min(range[1], totalRows) : totalRows;

  return {
    startRow,
    endRow,
    topPadding: startRow * rowHeight,
    bottomPadding: Math.max(0, (totalRows - endRow) * rowHeight),
  };
}

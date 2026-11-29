import { type ReactNode, useCallback, useRef, useState } from 'react';
import { cx } from './ui';

/**
 * Two panes with a draggable divider. `initial` is the share of the first pane (0..1).
 * The share is remembered per `storageKey`.
 */
export function SplitPane({
  direction,
  initial,
  min = 0.15,
  storageKey,
  first,
  second,
}: {
  direction: 'horizontal' | 'vertical';
  initial: number;
  min?: number;
  storageKey: string;
  first: ReactNode;
  second: ReactNode;
}) {
  const [ratio, setRatio] = useState(() => {
    const stored = Number(localStorage.getItem(`bb.split.${storageKey}`));
    return stored > 0 && stored < 1 ? stored : initial;
  });
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      const el = box.current;
      if (!el) return;
      setDragging(true);
      const rect = el.getBoundingClientRect();
      const move = (ev: PointerEvent) => {
        const pos = direction === 'horizontal' ? (ev.clientX - rect.left) / rect.width : (ev.clientY - rect.top) / rect.height;
        const r = Math.min(1 - min, Math.max(min, pos));
        setRatio(r);
        localStorage.setItem(`bb.split.${storageKey}`, String(r));
      };
      const up = () => {
        setDragging(false);
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    },
    [direction, min, storageKey],
  );

  const horizontal = direction === 'horizontal';
  return (
    <div ref={box} className={cx('flex h-full w-full min-h-0 min-w-0', horizontal ? 'flex-row' : 'flex-col', dragging && 'select-none')}>
      <div className="min-h-0 min-w-0 overflow-hidden" style={{ flex: `${ratio} 1 0` }}>
        {first}
      </div>
      <div className={cx('split-handle', direction, dragging && 'dragging')} onPointerDown={onPointerDown} />
      <div className="min-h-0 min-w-0 overflow-hidden" style={{ flex: `${1 - ratio} 1 0` }}>
        {second}
      </div>
    </div>
  );
}

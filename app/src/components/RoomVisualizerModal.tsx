"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { RotateCcw, X } from "lucide-react";
import {
  DEFAULT_ROOM_PLACEMENT,
  DHAKA_ROOM_PRESETS,
  ROOM_PLACEMENT_MAX,
  ROOM_PLACEMENT_MIN,
  ROOM_SCALE_MAX,
  ROOM_SCALE_MIN,
  clampRoomPlacement,
  type RoomPlacement,
} from "@/lib/dhaka-room-presets";

const COPY = {
  en: {
    title: "See it in your Dhaka room",
    subtitle: "Pick a room, drag the product and adjust its size.",
    presets: "Room presets",
    scale: "Product size",
    reset: "Reset placement",
    close: "Close visualizer",
    dragHint: "Drag to reposition. Use arrow keys to nudge and plus or minus to resize.",
    previewLabel: "Product preview in room",
    scaleValue: (value: number) => `${value.toFixed(2)}×`,
  },
  bn: {
    title: "ঢাকার ঘরে দেখে নিন",
    subtitle: "ঘর বাছুন, পণ্যটি সরান এবং আকার ঠিক করুন।",
    presets: "ঘরের প্রিসেট",
    scale: "পণ্যের আকার",
    reset: "জায়গা রিসেট করুন",
    close: "ভিজ্যুয়ালাইজার বন্ধ করুন",
    dragHint: "সরাতে টানুন। তীর চিহ্ন দিয়ে সরান, প্লাস বা মাইনাস দিয়ে আকার বদলান।",
    previewLabel: "ঘরে পণ্যের প্রিভিউ",
    scaleValue: (value: number) => `${value.toFixed(2)}×`,
  },
} as const;

function movePlacement(
  current: RoomPlacement,
  dx: number,
  dy: number
): RoomPlacement {
  return clampRoomPlacement({
    x: current.x + dx,
    y: current.y + dy,
    scale: current.scale,
  });
}

export function RoomVisualizerModal({
  open,
  onClose,
  locale,
  imageSrc,
  imageAlt,
  productName,
}: {
  open: boolean;
  onClose: () => void;
  locale: "en" | "bn";
  imageSrc: string;
  imageAlt?: string;
  productName?: string;
}) {
  const c = COPY[locale];
  const titleId = `room-visualizer-title-${useId()}`;
  const [presetId, setPresetId] = useState(
    DHAKA_ROOM_PRESETS[0]!.id
  );
  const [placement, setPlacement] = useState<RoomPlacement>({
    ...DEFAULT_ROOM_PLACEMENT,
  });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStateRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const preset =
    DHAKA_ROOM_PRESETS.find((item) => item.id === presetId) ??
    DHAKA_ROOM_PRESETS[0]!;
  const alt =
    imageAlt ?? productName ?? (locale === "bn" ? "পণ্যের ছবি" : "Product");

  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setPlacement({ ...DEFAULT_ROOM_PLACEMENT });
      setDragging(false);
      dragStateRef.current = null;
    }
  }, [open]);

  const resetPlacement = useCallback(() => {
    setPlacement({ ...DEFAULT_ROOM_PLACEMENT });
  }, []);

  const updatePlacement = useCallback(
    (next: RoomPlacement) => {
      setPlacement(clampRoomPlacement(next));
    },
    []
  );

  const onStagePointerDown = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const pointerX = clampRoomPlacement({
        x: (event.clientX - rect.left) / rect.width,
        y: (event.clientY - rect.top) / rect.height,
        scale: placement.scale,
      });
      dragStateRef.current = {
        pointerId: event.pointerId,
        offsetX: pointerX.x - placement.x,
        offsetY: pointerX.y - placement.y,
      };
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointer capture may not be supported; drag still works in-bounds.
      }
      setDragging(true);
      event.preventDefault();
    },
    [placement]
  );

  const onStagePointerMove = useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const pointerX = (event.clientX - rect.left) / rect.width;
      const pointerY = (event.clientY - rect.top) / rect.height;
      updatePlacement({
        x: pointerX - drag.offsetX,
        y: pointerY - drag.offsetY,
        scale: placement.scale,
      });
    },
    [placement.scale, updatePlacement]
  );

  const endDrag = useCallback((event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragStateRef.current = null;
    setDragging(false);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture may already have been released.
    }
  }, []);

  const onPreviewKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLButtonElement>) => {
      const step = 0.025;
      const scaleStep = 0.05;
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          setPlacement((current) => movePlacement(current, -step, 0));
          break;
        case "ArrowRight":
          event.preventDefault();
          setPlacement((current) => movePlacement(current, step, 0));
          break;
        case "ArrowUp":
          event.preventDefault();
          setPlacement((current) => movePlacement(current, 0, -step));
          break;
        case "ArrowDown":
          event.preventDefault();
          setPlacement((current) => movePlacement(current, 0, step));
          break;
        case "+":
        case "=":
          event.preventDefault();
          setPlacement((current) =>
            clampRoomPlacement({
              ...current,
              scale: current.scale + scaleStep,
            })
          );
          break;
        case "-":
        case "_":
          event.preventDefault();
          setPlacement((current) =>
            clampRoomPlacement({
              ...current,
              scale: current.scale - scaleStep,
            })
          );
          break;
        default:
          break;
      }
    },
    []
  );

  if (!open) return null;

  const translateX = (placement.x - 0.5) * 100;
  const translateY = (placement.y - 0.5) * 100;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="haat-backdrop fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "var(--overlay-scrim)" }}
      onClick={onClose}
    >
      <div
        className="haat-modal relative grid max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-border bg-surface shadow-xl md:grid-cols-12"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label={c.close}
          className="haat-icon-btn absolute right-4 top-4 z-20 inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-ink hover:bg-surface-warm"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="p-5 md:col-span-7 md:p-6">
          <h2
            id={titleId}
            className="pr-12 font-display text-2xl font-medium text-ink"
          >
            {c.title}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">{c.subtitle}</p>

          <div
            ref={stageRef}
            className="relative mt-4 aspect-[4/3] w-full touch-none select-none overflow-hidden rounded-xl border border-border"
            style={{
              backgroundColor: `var(${preset.wallToken})`,
              backgroundImage: `linear-gradient(180deg, transparent 58%, var(${preset.floorToken}) 58%)`,
            }}
            onPointerDown={onStagePointerDown}
            onPointerMove={onStagePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage: `radial-gradient(circle at 78% 18%, color-mix(in srgb, var(${preset.accentToken}) 42%, transparent) 0%, transparent 52%)`,
              }}
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 left-0 right-0 h-[42%] border-t border-border/60"
              style={{
                backgroundColor: `color-mix(in srgb, var(${preset.floorToken}) 82%, var(--bg))`,
              }}
            />

            <div
              className="pointer-events-none absolute inset-0 will-change-transform"
              style={{
                transform: `translate3d(${translateX}%, ${translateY}%, 0) scale(${placement.scale})`,
                transformOrigin: "center center",
                transition: dragging
                  ? "none"
                  : "transform 140ms var(--ease-haat)",
              }}
            >
              <div className="flex h-full w-full items-center justify-center">
                <button
                  type="button"
                  aria-label={`${c.previewLabel} — ${alt}. ${c.dragHint}`}
                  onKeyDown={onPreviewKeyDown}
                  className="pointer-events-auto relative h-36 w-36 cursor-grab touch-none overflow-hidden rounded-xl border border-border bg-surface/80 shadow-lg haat-press active:cursor-grabbing sm:h-44 sm:w-44"
                  style={{
                    backgroundImage:
                      "linear-gradient(145deg, var(--glass-highlight), transparent)",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={imageSrc}
                    alt={alt}
                    draggable={false}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-contain p-2"
                  />
                </button>
              </div>
            </div>
          </div>

          <p className="mt-2 text-xs text-ink-muted">{c.dragHint}</p>
        </div>

        <div className="border-t border-border bg-surface-warm/60 p-5 md:col-span-5 md:border-l md:border-t-0 md:p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-ink-muted">
            {c.presets}
          </p>
          <div className="mt-2 space-y-2">
            {DHAKA_ROOM_PRESETS.map((item) => {
              const active = item.id === preset.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPresetId(item.id)}
                  className={`haat-press flex w-full items-start gap-3 rounded-lg border p-3 text-left ${
                    active
                      ? "border-primary bg-primary/10"
                      : "border-border bg-surface hover:border-primary/50"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-9 w-9 shrink-0 rounded-md border border-border"
                    style={{
                      backgroundColor: `var(${item.wallToken})`,
                      backgroundImage: `linear-gradient(180deg, transparent 55%, var(${item.accentToken}) 55%)`,
                    }}
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-ink">
                      {locale === "bn" ? item.nameBn : item.nameEn}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">
                      {locale === "bn"
                        ? item.lightingMoodBn
                        : item.lightingMoodEn}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`${titleId}-scale`}
                className="text-xs font-medium text-ink"
              >
                {c.scale}
              </label>
              <span className="tabular-price text-xs text-ink-muted">
                {c.scaleValue(placement.scale)}
              </span>
            </div>
            <input
              id={`${titleId}-scale`}
              type="range"
              min={ROOM_SCALE_MIN}
              max={ROOM_SCALE_MAX}
              step={0.05}
              value={placement.scale}
              onChange={(event) => {
                const start = Number(event.target.value);
                updatePlacement({
                  x: Math.min(
                    ROOM_PLACEMENT_MAX,
                    Math.max(ROOM_PLACEMENT_MIN, placement.x)
                  ),
                  y: Math.min(
                    ROOM_PLACEMENT_MAX,
                    Math.max(ROOM_PLACEMENT_MIN, placement.y)
                  ),
                  scale: start,
                });
              }}
              className="mt-2 w-full accent-primary"
            />
          </div>

          <button
            type="button"
            onClick={resetPlacement}
            className="haat-press mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-border bg-surface px-4 text-xs font-medium text-ink hover:border-primary hover:bg-surface-warm"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            {c.reset}
          </button>
        </div>
      </div>
    </div>
  );
}

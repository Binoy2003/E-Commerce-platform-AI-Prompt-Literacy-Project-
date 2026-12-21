"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const WHEEL_SPEED_MULTIPLIER = 1.15;
const DAMPING_RATE = 14.0;
const MAX_DT_SECONDS = 0.05;
const STOP_EPSILON_PX = 0.5;
const EXTERNAL_SCROLL_THRESHOLD_PX = 2;
const LINE_HEIGHT_PX = 16;

interface ScrollState {
  currentY: number;
  targetY: number;
  lastAppliedY: number;
  rafId: number | null;
  lastFrameTime: number;
  isApplyingScroll: boolean;
  prefersReducedMotion: boolean;
}

function getMaxScrollY(): number {
  return Math.max(
    0,
    document.documentElement.scrollHeight - window.innerHeight,
  );
}

function normalizeWheelDeltaY(event: WheelEvent): number {
  if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) {
    return event.deltaY * LINE_HEIGHT_PX;
  }
  if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) {
    return event.deltaY * window.innerHeight;
  }
  return event.deltaY;
}

function isRootScrollLocked(): boolean {
  const htmlOverflow = window.getComputedStyle(document.documentElement).overflowY;
  const bodyOverflow = document.body
    ? window.getComputedStyle(document.body).overflowY
    : "visible";
  return (
    htmlOverflow === "hidden" ||
    htmlOverflow === "clip" ||
    bodyOverflow === "hidden" ||
    bodyOverflow === "clip"
  );
}

function shouldDeferToNativeScroll(target: EventTarget | null, deltaY: number): boolean {
  let node: Element | null =
    target instanceof Element
      ? target
      : target instanceof Node
        ? target.parentElement
        : null;

  while (node && node !== document.documentElement) {
    const tag = node.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
      return true;
    }

    if (
      node.getAttribute("role") === "dialog" ||
      node.getAttribute("aria-modal") === "true" ||
      node.hasAttribute("data-native-scroll")
    ) {
      return true;
    }

    const overflowY = window.getComputedStyle(node).overflowY;
    if (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") {
      if (node.scrollHeight > node.clientHeight + 1) {
        const canScrollDown =
          deltaY > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1;
        const canScrollUp = deltaY < 0 && node.scrollTop > 1;
        if (canScrollDown || canScrollUp) {
          return true;
        }
      }
    }

    node = node.parentElement;
  }

  return false;
}

/**
 * Provides frame-rate-independent damped vertical wheel scrolling while
 * preserving native scroll in dialogs, form controls, and inner containers,
 * as well as CSS smooth anchor navigation and reduced-motion preferences.
 */
export function SmoothScroll() {
  const pathname = usePathname();
  const stateRef = useRef<ScrollState | null>(null);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initialY = window.scrollY;

    const state: ScrollState = {
      currentY: initialY,
      targetY: initialY,
      lastAppliedY: initialY,
      rafId: null,
      lastFrameTime: 0,
      isApplyingScroll: false,
      prefersReducedMotion: mediaQuery.matches,
    };
    stateRef.current = state;

    const stopAnimation = () => {
      if (state.rafId !== null) {
        window.cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      state.lastFrameTime = 0;
    };

    const syncFromWindow = () => {
      stopAnimation();
      const y = window.scrollY;
      state.currentY = y;
      state.targetY = y;
      state.lastAppliedY = y;
    };

    const applyInstantScroll = (y: number) => {
      const clamped = Math.max(0, Math.min(getMaxScrollY(), y));
      state.isApplyingScroll = true;
      state.lastAppliedY = clamped;
      window.scrollTo({ top: clamped, behavior: "instant" });
      state.lastAppliedY = window.scrollY;
      state.isApplyingScroll = false;
    };

    const tick = (now: number) => {
      if (state.prefersReducedMotion) {
        stopAnimation();
        return;
      }

      const maxScroll = getMaxScrollY();
      state.targetY = Math.max(0, Math.min(maxScroll, state.targetY));

      const rawDt = state.lastFrameTime > 0 ? (now - state.lastFrameTime) / 1000 : 1 / 60;
      const dt = Math.min(MAX_DT_SECONDS, Math.max(0, rawDt));
      state.lastFrameTime = now;

      const alpha = 1 - Math.exp(-DAMPING_RATE * dt);
      state.currentY += (state.targetY - state.currentY) * alpha;

      if (Math.abs(state.targetY - state.currentY) < STOP_EPSILON_PX) {
        state.currentY = state.targetY;
        applyInstantScroll(state.targetY);
        stopAnimation();
        return;
      }

      applyInstantScroll(state.currentY);
      state.rafId = window.requestAnimationFrame(tick);
    };

    const handleWheel = (event: WheelEvent) => {
      if (
        state.prefersReducedMotion ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey
      ) {
        return;
      }

      if (event.deltaY === 0 || Math.abs(event.deltaY) < Math.abs(event.deltaX)) {
        return;
      }

      if (isRootScrollLocked() || shouldDeferToNativeScroll(event.target, event.deltaY)) {
        return;
      }

      const normalizedDelta = normalizeWheelDeltaY(event);
      if (normalizedDelta === 0) {
        return;
      }

      if (state.rafId === null) {
        const y = window.scrollY;
        state.currentY = y;
        state.targetY = y;
        state.lastAppliedY = y;
      }

      const maxScroll = getMaxScrollY();
      const nextTargetY = Math.max(
        0,
        Math.min(maxScroll, state.targetY + normalizedDelta * WHEEL_SPEED_MULTIPLIER),
      );

      if (
        state.rafId === null &&
        nextTargetY === state.targetY &&
        Math.abs(nextTargetY - state.currentY) < STOP_EPSILON_PX
      ) {
        return;
      }

      event.preventDefault();
      state.targetY = nextTargetY;

      if (state.rafId === null) {
        state.lastFrameTime = performance.now();
        state.rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleScroll = () => {
      if (state.isApplyingScroll) {
        return;
      }

      const actualY = window.scrollY;
      if (Math.abs(actualY - state.lastAppliedY) > EXTERNAL_SCROLL_THRESHOLD_PX) {
        syncFromWindow();
      }
    };

    const handleMotionChange = (event: MediaQueryListEvent) => {
      state.prefersReducedMotion = event.matches;
      syncFromWindow();
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("hashchange", syncFromWindow);
    mediaQuery.addEventListener("change", handleMotionChange);

    return () => {
      stopAnimation();
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("hashchange", syncFromWindow);
      mediaQuery.removeEventListener("change", handleMotionChange);
      stateRef.current = null;
    };
  }, []);

  useEffect(() => {
    const state = stateRef.current;
    if (!state) {
      return;
    }

    if (state.rafId !== null) {
      window.cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    state.lastFrameTime = 0;
    const y = window.scrollY;
    state.currentY = y;
    state.targetY = y;
    state.lastAppliedY = y;
  }, [pathname]);

  return null;
}

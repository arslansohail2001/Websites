"use client";

import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { ArrowRight } from "lucide-react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip, SplitText);
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.(REDUCED_MOTION_QUERY)?.matches ?? false;
}

function subscribeToReducedMotion(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQueryList.addEventListener("change", callback);
  return () => mediaQueryList.removeEventListener("change", callback);
}

function getServerReducedMotionSnapshot() {
  return false;
}

function usePrefersReducedMotion() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    prefersReducedMotion,
    getServerReducedMotionSnapshot
  );
}

const CAPTION_FONT_VW = 1;
const CAPTION_LINE_RATIO = 1.3;
const CAPTION_LINE_VW = CAPTION_FONT_VW * CAPTION_LINE_RATIO;
const CAPTION_MOBILE_LINE_RATIO = 1.5;
const CAPTION_MOBILE_LINE = `${3 * CAPTION_MOBILE_LINE_RATIO}vw`;
const CAPTION_MOBILE_LINE_SM = `${3.5 * CAPTION_MOBILE_LINE_RATIO}vw`;

export interface GsapFlipCardItem {
  id?: string | number;
  image: string;
  alt?: string;
  caption?: string;
  label?: string;
}

export interface GsapFlipCardProps {
  items: GsapFlipCardItem[];
  title?: string;
  meta?: string;
  description?: string;
  backgroundColor?: string;
  textColor?: string;
  mutedColor?: string;
  rounded?: number;
  thumbWidth?: number;
  thumbHeight?: number;
  thumbGap?: number;
  heroWidth?: number;
  heroHeight?: number;
  duration?: number;
  ease?: string;
  showCounter?: boolean;
  captionLines?: number;
  captionFadeDuration?: number;
  captionRevealDuration?: number;
  captionLineStagger?: number;
  onSelectHero?: (item: GsapFlipCardItem, index: number) => void;
  className?: string;
}

export default function GsapFlipCard({
  items,
  title = "Wedding Invites",
  meta = "Baroque Invites / Collections",
  description = "Tap any frame to bring it forward, or click View Collection to browse the full gallery.",
  backgroundColor = "#ffffff",
  textColor = "#1A1A1A",
  mutedColor = "#6B6B6B",
  rounded = 16,
  thumbWidth = 96,
  thumbHeight = 108,
  thumbGap = 10,
  heroWidth = 440,
  heroHeight = 540,
  duration = 0.7,
  ease = "power3.inOut",
  showCounter = false,
  captionLines = 2,
  captionFadeDuration = 0.25,
  captionRevealDuration = 0.55,
  captionLineStagger = 0.07,
  onSelectHero,
  className = "",
}: GsapFlipCardProps) {
  const reducedMotion = usePrefersReducedMotion();
  const [order, setOrder] = useState<number[]>(() => items.map((_, i) => i));
  const [stageWidth, setStageWidth] = useState(0);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Map<number, HTMLButtonElement>>(new Map());
  const flipStateRef = useRef<ReturnType<typeof Flip.getState> | null>(null);
  const isAnimatingRef = useRef(false);
  const [shownCaption, setShownCaption] = useState<string | undefined>(
    () => items[0]?.caption
  );
  const captionRef = useRef<HTMLParagraphElement | null>(null);
  const captionTweenRef = useRef<gsap.core.Tween | null>(null);
  const captionSplitRef = useRef<SplitText | null>(null);

  const revertCaptionSplit = useCallback(() => {
    captionSplitRef.current?.revert();
    captionSplitRef.current = null;
  }, []);

  useEffect(() => {
    setOrder(items.map((_, i) => i));
  }, [items]);

  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const measure = () => setStageWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const registerCard = useCallback((index: number, node: HTMLButtonElement | null) => {
    if (node) cardRefs.current.set(index, node);
    else cardRefs.current.delete(index);
  }, []);

  const orderedCards = useCallback(
    () => order.map((i) => cardRefs.current.get(i)).filter(Boolean) as HTMLButtonElement[],
    [order]
  );

  const isMobile = stageWidth > 0 && stageWidth < 768;
  const isNarrow = stageWidth > 0 && stageWidth < 900;
  const railCount = Math.max(items.length - 1, 0);
  const cols = Math.max(1, Math.ceil(railCount / 2));
  const scale = isNarrow ? Math.min(1, stageWidth / 900) : 1;
  const railX = Math.max(24, stageWidth * 0.04);
  const hW = Math.min(heroWidth * scale, stageWidth * 0.38);
  const hH = heroHeight * (hW / heroWidth || 1);
  const heroX = stageWidth - hW - railX;
  const leftAreaW = Math.max(260, heroX - railX - 24);
  const gap = Math.max(18, 20 * scale);
  const tW = railCount > 0 ? Math.min(210 * scale, (leftAreaW - (cols - 1) * gap) / cols) : thumbWidth * scale;
  const tH = tW * 1.15;

  const slotBox = useCallback(
    (slot: number) => {
      if (slot === 0) {
        return { x: heroX, y: 0, w: hW, h: hH, r: rounded * scale, z: items.length + 1 };
      }
      const idx = slot - 1;
      const row = Math.floor(idx / cols);
      const col = idx % cols;
      return {
        x: railX + col * (tW + gap),
        y: -175 * scale + row * (tH + 115 * scale),
        w: tW,
        h: tH + 74,
        r: rounded * 0.55 * scale,
        z: items.length - slot,
      };
    },
    [heroX, hW, hH, railX, cols, tW, tH, gap, rounded, scale, items.length]
  );

  const select = useCallback(
    (itemIndex: number) => {
      if (itemIndex === order[0]) {
        if (onSelectHero) {
          onSelectHero(items[itemIndex], itemIndex);
        }
        return;
      }
      if (isAnimatingRef.current) return;
      if (!isMobile) {
        flipStateRef.current = Flip.getState(orderedCards(), { props: "borderRadius" });
      }
      setOrder((prev) => {
        const next = [...prev];
        const from = next.indexOf(itemIndex);
        next[from] = next[0];
        next[0] = itemIndex;
        return next;
      });
    },
    [order, orderedCards, isMobile, onSelectHero, items]
  );

  useLayoutEffect(() => {
    const state = flipStateRef.current;
    if (!state) return;
    flipStateRef.current = null;
    if (reducedMotion || isMobile) return;
    isAnimatingRef.current = true;
    Flip.from(state, {
      duration,
      ease,
      absolute: true,
      props: "borderRadius",
      onEnter: (els) => gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration }),
      onComplete: () => {
        isAnimatingRef.current = false;
      },
    });
  }, [order, duration, ease, reducedMotion, isMobile]);

  const nextCaption = items[order[0]]?.caption;
  const activeCaption = reducedMotion ? nextCaption : shownCaption;

  useEffect(() => {
    if (reducedMotion || nextCaption === shownCaption) return;
    const el = captionRef.current;
    if (!el) {
      revertCaptionSplit();
      setShownCaption(nextCaption);
      return;
    }
    captionTweenRef.current?.kill();
    captionTweenRef.current = gsap.to(el, {
      opacity: 0,
      y: -8,
      duration: captionFadeDuration,
      ease: "power2.in",
      onComplete: () => {
        revertCaptionSplit();
        setShownCaption(nextCaption);
      },
    });
  }, [nextCaption, shownCaption, reducedMotion, captionFadeDuration, revertCaptionSplit]);

  useLayoutEffect(() => {
    const el = captionRef.current;
    if (!el || !activeCaption) return;
    if (reducedMotion) {
      revertCaptionSplit();
      gsap.set(el, { opacity: 1, y: 0 });
      return;
    }
    captionTweenRef.current?.kill();
    revertCaptionSplit();
    gsap.set(el, { opacity: 1, y: 0 });
    const split = SplitText.create(el, {
      type: "lines",
      linesClass: "hxs-caption-line",
      mask: "lines",
    });
    captionSplitRef.current = split;
    const lines = split.lines;
    if (!lines?.length) {
      revertCaptionSplit();
      return;
    }
    gsap.set(lines, { yPercent: 100 });
    captionTweenRef.current = gsap.to(lines, {
      yPercent: 0,
      duration: captionRevealDuration,
      stagger: captionLineStagger,
      ease: "power3.out",
    });
    return () => {
      captionTweenRef.current?.kill();
      revertCaptionSplit();
    };
  }, [activeCaption, reducedMotion, captionRevealDuration, captionLineStagger, revertCaptionSplit]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (items.length < 2) return;
      if (e.key === "ArrowDown" || e.key === "ArrowRight") select(order[1]);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") select(order[order.length - 1]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [order, select, items.length]);

  if (items.length === 0) return null;

  const heroItemIndex = order[0];
  const heroItem = items[heroItemIndex];
  const heroSlotLabel = heroItemIndex + 1;

  const cardStyle = (itemIndex: number): CSSProperties => {
    const slot = order.indexOf(itemIndex);
    const box = slotBox(slot);
    return {
      position: "absolute",
      left: box.x,
      top: "50%",
      width: box.w,
      height: box.h,
      borderRadius: box.r,
      transform: `translateY(calc(-50% + ${box.y}px))`,
      zIndex: box.z,
    };
  };

  if (isMobile) {
    return (
      <div
        ref={rootRef}
        className={`hxs-gsap-flip-card relative w-full min-h-[75vh] overflow-y-auto ${className}`}
        style={{ background: backgroundColor, color: textColor }}
      >
        <div className="px-[5vw] py-8 flex flex-col gap-6">
          {showCounter && (
            <div className="text-xs tracking-[0.02em]">
              <span className="font-semibold">
                {String(heroSlotLabel).padStart(2, "0")}
              </span>
              <span style={{ color: mutedColor }}>
                {" "}
                / {String(items.length).padStart(2, "0")}
              </span>
            </div>
          )}

          {heroItem && (
            <div
              onClick={() => onSelectHero?.(heroItem, heroItemIndex)}
              className="relative w-full aspect-[4/5] overflow-hidden bg-[#d8d8d4] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)] cursor-pointer"
              style={{ borderRadius: rounded }}
            >
              <img
                src={heroItem.image}
                alt={heroItem.alt ?? ""}
                draggable={false}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {order.slice(1).map((itemIndex) => {
              const item = items[itemIndex];
              if (!item) return null;
              return (
                <div key={item.id ?? itemIndex} className="group flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => select(itemIndex)}
                    aria-label={item.alt ?? item.caption ?? `Image ${itemIndex + 1}`}
                    className="relative p-0 border-none overflow-hidden aspect-4/5 w-full bg-[#d8d8d4] shadow-md transition-all duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.02] active:scale-[0.98] [-webkit-tap-highlight-color:transparent]"
                    style={{ borderRadius: rounded * 0.6 }}
                  >
                    <img
                      src={item.image}
                      alt={item.alt ?? ""}
                      draggable={false}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  </button>
                  <span className="text-xs font-serif text-[#1A1A1A] truncate w-full text-center">
                    {item.label ?? item.alt}
                  </span>
                  {onSelectHero && (
                    <button
                      type="button"
                      onClick={() => onSelectHero(item, itemIndex)}
                      className="inline-flex items-center gap-1 border border-[#C9A84C]/60 text-[#1A1A1A] hover:bg-[#C9A84C] hover:text-black transition-colors px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-medium"
                    >
                      <span>View Collection</span>
                      <ArrowRight size={10} />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      className={`hxs-gsap-flip-card relative w-full min-h-[820px] overflow-hidden ${className}`}
      style={{ background: backgroundColor, color: textColor }}
    >
      {showCounter && (
        <div className="absolute top-6 left-8 text-xs tracking-[0.02em] z-60">
          <span className="font-semibold">{String(heroSlotLabel).padStart(2, "0")}</span>
          <span style={{ color: mutedColor }}> / {String(items.length).padStart(2, "0")}</span>
        </div>
      )}

      <div ref={stageRef} className="relative w-full min-h-[760px]">
        {items.map((item, itemIndex) => {
          const isHero = itemIndex === heroItemIndex;
          return (
            <button
              key={item.id ?? itemIndex}
              type="button"
              ref={(n) => registerCard(itemIndex, n)}
              data-flip-id={`hxs-card-${item.id ?? itemIndex}`}
              onClick={() => select(itemIndex)}
              aria-label={item.alt ?? item.caption ?? `Image ${itemIndex + 1}`}
              aria-current={isHero || undefined}
              tabIndex={isHero ? -1 : 0}
              className="group p-0 border-none bg-transparent [-webkit-tap-highlight-color:transparent] cursor-pointer flex flex-col items-center"
              style={cardStyle(itemIndex)}
            >
              <div
                className="relative flex-1 w-full overflow-hidden bg-[#d8d8d4] shadow-[0_18px_40px_-24px_rgba(0,0,0,0.45)] transition-all duration-300 ease-out group-hover:-translate-y-2 group-hover:scale-[1.03] group-hover:shadow-[0_24px_48px_-18px_rgba(0,0,0,0.45)]"
                style={{ borderRadius: isHero ? rounded * scale : rounded * 0.55 * scale }}
              >
                <img
                  src={item.image}
                  alt={item.alt ?? ""}
                  draggable={false}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              {!isHero && (
                <div className="mt-2 w-full flex flex-col items-center text-center gap-1">
                  <span className="text-xs font-serif text-[#1A1A1A] truncate w-full">
                    {item.label ?? item.alt}
                  </span>
                  {onSelectHero && (
                    <span
                      role="link"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectHero(item, itemIndex);
                      }}
                      className="inline-flex items-center gap-1 border border-[#C9A84C]/60 text-[#1A1A1A] hover:bg-[#C9A84C] hover:text-black transition-colors px-3 py-1 rounded-full text-[10px] uppercase tracking-wider font-medium"
                    >
                      <span>View Collection</span>
                      <ArrowRight size={10} />
                    </span>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

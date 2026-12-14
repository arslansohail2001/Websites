"use client";

import {
  motion,
  useTransform,
  useReducedMotion,
  useMotionValue,
  useSpring,
  animate,
  MotionValue,
} from "framer-motion";
import { useEffect, useRef, useState } from "react";

export interface TunnelCardItem {
  src: string;
  title: string;
}

interface TunnelCardData {
  item: TunnelCardItem;
  angleCos: number;
  angleSin: number;
  radiusFactorX: number;
  radiusFactorY: number;
  rotationZ: number;
  index: number;
}

const PARALLAX_SPRING = { stiffness: 60, damping: 25, mass: 0.5 };

interface StageDimensions {
  width: number;
  height: number;
  isMobile: boolean;
}

function useCameraParallax(enabled: boolean) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, PARALLAX_SPRING);
  const y = useSpring(rawY, PARALLAX_SPRING);

  useEffect(() => {
    if (!enabled) return;
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2);
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [enabled, rawX, rawY]);

  return { x, y };
}

interface TunnelCardProps {
  card: TunnelCardData;
  progress: MotionValue<number>;
  bundle: MotionValue<number>;
  pointer: { x: MotionValue<number>; y: MotionValue<number> };
  total: number;
  stage: StageDimensions;
  onCardClick?: (index: number) => void;
}

function TunnelCard({ card, progress, bundle, pointer, total, stage, onCardClick }: TunnelCardProps) {
  const staggerSpan = 0.55;
  const start = (card.index / total) * (1 - staggerSpan);
  const end = start + staggerSpan;

  const localProgress = useTransform(progress, [start, end], [0, 1]);

  const startZ = 10;
  const nearZ = stage.isMobile ? 380 : 540;
  const z = useTransform(localProgress, [0, 1], [startZ, nearZ]);

  const opacity = useTransform(
    [bundle, progress, localProgress],
    ([b, p, lp]: number[]) => {
      if (p <= 0.001) {
        // Card bundle sits inside the envelope (hidden until flap opens at b ~ 0.08)
        return Math.max(0, Math.min(1, (b - 0.08) / 0.18));
      }
      if (lp >= 0.76) {
        return Math.max(0, 1 - (lp - 0.76) / 0.22);
      }
      return 1;
    }
  );

  const cardWidth = stage.isMobile
    ? Math.max(92, Math.min(125, stage.width * 0.26))
    : Math.max(120, Math.min(170, stage.width * 0.11));

  const baseX = card.angleCos * (stage.width * card.radiusFactorX);
  const baseY = card.angleSin * (stage.height * card.radiusFactorY);
  const panStrength = stage.isMobile ? 20 : 45;

  const centeredIndex = card.index - (total - 1) / 2;

  const transform = useTransform(
    [bundle, localProgress, z, pointer.x, pointer.y],
    ([b, lp, currZ, px, py]: number[]) => {
      // Exact Le Invite open / extract / settle math for the card bundle
      const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
      const ease = (a: number, bv: number, v: number) => {
        const t = clamp01((v - a) / (bv - a));
        return t * t * (3 - 2 * t);
      };
      const mix = (a: number, bv: number, t: number) => a + (bv - a) * t;

      const open = ease(0.08, 0.28, b);
      const extract = ease(0.28, 0.48, b);
      const settle = ease(0.48, 0.65, b);

      const s = Math.min(0.88, (stage.width * (stage.isMobile ? 0.88 : 0.7)) / 680, stage.height / 820);
      const openOffset = Math.max(0, 38 - (stage.height * 0.56 - 495 * s)) * open;
      const envAngle = mix(-5, -1.5, open);
      const extractedY = openOffset - 145 * s * extract;
      const cardY = mix(extractedY, -stage.height * 0.04, settle);
      const cardX = mix(-Math.sin((envAngle * Math.PI) / 180) * (-145 * s * extract), 0, settle);
      const bundleRot = mix(envAngle, 0, settle) + centeredIndex * (1.1 + 1.4 * settle);
      const bundleScale = mix(0.55 * s, 0.72, settle);

      const bundlePosX = cardX + centeredIndex * (2.5 + 4.5 * settle);
      const bundlePosY = stage.height * 0.06 + cardY;

      // Tunnel pose: fan out smoothly at a constant slow forward speed (startZ -> nearZ)
      const tunnelX = baseX - px * panStrength;
      const tunnelY = baseY - py * panStrength;

      const fan = clamp01(lp / 0.65);

      const x = bundlePosX + (tunnelX - bundlePosX) * fan;
      const y = bundlePosY + (tunnelY - bundlePosY) * fan;
      const scale = bundleScale + (0.88 - bundleScale) * fan;
      const rot = bundleRot + (card.rotationZ - bundleRot) * fan;

      return `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), ${currZ}px) scale(${scale}) rotateZ(${rot}deg)`;
    }
  );

  return (
    <motion.div
      style={{
        width: cardWidth,
        transform,
        opacity,
        zIndex: card.index + 1,
      }}
      className="pointer-events-auto absolute left-1/2 top-1/2 aspect-[4/5] will-change-transform select-none cursor-pointer"
      onClick={() => onCardClick?.(card.index)}
    >
      <div className="group relative h-full w-full overflow-hidden rounded-2xl bg-white shadow-xl shadow-black/10 ring-1 ring-[#C9A84C]/30 hover:ring-[#C9A84C] hover:shadow-2xl hover:shadow-[#C9A84C]/25 transition-all duration-500">
        <img
          src={card.item.src}
          alt={card.item.title}
          draggable={false}
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex items-end p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-serif tracking-wider uppercase text-white/95 drop-shadow-md">
            {card.item.title}
          </span>
        </div>
      </div>
    </motion.div>
  );
}

export interface PerspectiveTunnelHeroProps {
  folderName: string;
  eyebrow?: string;
  description?: string;
  cards?: TunnelCardItem[];
  onCardClick?: (index: number) => void;
}

export default function PerspectiveTunnelHero({
  folderName,
  eyebrow = "BAROQUE COLLECTION",
  description = "Scroll down to browse the full gallery of designs below.",
  cards = [],
  onCardClick,
}: PerspectiveTunnelHeroProps) {
  const reduce = useReducedMotion();

  const [stage, setStage] = useState<StageDimensions>({
    width: 1440,
    height: 900,
    isMobile: false,
  });

  useEffect(() => {
    const updateDimensions = () => {
      setStage({
        width: window.innerWidth,
        height: window.innerHeight,
        isMobile: window.innerWidth < 768,
      });
    };

    updateDimensions();
    window.addEventListener("resize", updateDimensions);
    return () => window.removeEventListener("resize", updateDimensions);
  }, []);

  // Build tunnel card geometries based on the input cards
  const displayCards: TunnelCardItem[] =
    cards.length > 0
      ? cards
      : [
          { src: "/assets/invites/sh-3.jpg", title: "Velvet Monogram" },
          { src: "/assets/invites/tri-1.jpg", title: "Tri-Fold Gold" },
          { src: "/assets/invites/40.jpg", title: "Regal Barat Suite" },
          { src: "/assets/invites/1.jpg", title: "Raw Silk Crest" },
          { src: "/assets/invites/sh-1.jpg", title: "Gold Foil Nikkah" },
          { src: "/assets/invites/MAROON-BUTTER-2.jpg", title: "Maroon Butterfly" },
          { src: "/assets/invites/asasas.jpg", title: "Crystal Acrylic" },
          { src: "/assets/invites/b11.jpg", title: "Emerald Shendi" },
          { src: "/assets/invites/more-3.jpg", title: "Wax Seal Monogram" },
        ];

  const tunnelCards: TunnelCardData[] = displayCards.map((item, i) => {
    const goldenAngle = i * 137.5 * (Math.PI / 180);
    const radiusFactorX = 0.28 + (i % 3) * 0.08;
    const radiusFactorY = 0.26 + (i % 2) * 0.09;

    return {
      item,
      angleCos: Math.cos(goldenAngle),
      angleSin: Math.sin(goldenAngle),
      radiusFactorX,
      radiusFactorY,
      rotationZ: (i % 2 === 0 ? 1 : -1) * (3 + (i % 5) * 2),
      index: i,
    };
  });

  // Auto-play using exact Le Invite open -> extract -> settle -> 3D tunnel sequence
  const [showTitle, setShowTitle] = useState(false);
  const [cardsReleased, setCardsReleased] = useState(false);
  const [flapBehind, setFlapBehind] = useState(false);
  const [envGone, setEnvGone] = useState(false);
  const bundleControlsRef = useRef<ReturnType<typeof animate> | null>(null);
  const controlsRef = useRef<ReturnType<typeof animate> | null>(null);

  const envP = useMotionValue(0);
  const rawProgress = useMotionValue(0);
  const smoothProgress = useSpring(rawProgress, {
    stiffness: 100,
    damping: 24,
    restDelta: 0.0001,
  });

  // Derived Le Invite envelope transforms from envP (0 -> 1)
  const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
  const easeSpan = (a: number, b: number, v: number) => {
    const t = clamp01((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const mixVal = (a: number, b: number, t: number) => a + (b - a) * t;

  const envS = Math.min(0.88, (stage.width * (stage.isMobile ? 0.88 : 0.7)) / 680, stage.height / 820);

  const envTransform = useTransform(envP, (p) => {
    const open = easeSpan(0.08, 0.28, p);
    const extract = easeSpan(0.28, 0.48, p);
    const settle = easeSpan(0.48, 0.65, p);
    const openOffset = Math.max(0, 38 - (stage.height * 0.56 - 495 * envS)) * open;
    const envY = openOffset + (390 * extract + 380 * settle) * envS;
    const envAngle = mixVal(-5, -1.5, open);
    return `translate(-50%, -50%) translateY(${envY}px) rotate(${envAngle}deg) scale(${envS})`;
  });

  const envShadowTransform = useTransform(envP, (p) => {
    const open = easeSpan(0.08, 0.28, p);
    const extract = easeSpan(0.28, 0.48, p);
    const settle = easeSpan(0.48, 0.65, p);
    const openOffset = Math.max(0, 38 - (stage.height * 0.56 - 495 * envS)) * open;
    const envY = openOffset + (390 * extract + 380 * settle) * envS;
    const envAngle = mixVal(-5, -1.5, open);
    return `translate(-50%, -50%) translateY(${envY + 20 * envS}px) rotate(${envAngle}deg) scale(${envS})`;
  });

  const envOpacity = useTransform(envP, (p) => 1 - easeSpan(0.48, 0.65, p));
  const envShadowOpacity = useTransform(envP, (p) => {
    const extract = easeSpan(0.28, 0.48, p);
    return (1 - easeSpan(0.48, 0.65, p)) * (1 - 0.35 * extract);
  });
  const flapTransform = useTransform(envP, (p) => {
    const open = easeSpan(0.08, 0.28, p);
    return `rotateX(${-178 * open}deg)`;
  });

  useEffect(() => {
    if (reduce) {
      envP.set(1);
      rawProgress.set(0.65);
      setShowTitle(true);
      setFlapBehind(true);
      setCardsReleased(true);
      setEnvGone(true);
      return;
    }

    // Single smooth timeline for envP: 0 -> 1 over 2.6s (gentle, unhurried pace)
    const tStart = window.setTimeout(() => {
      bundleControlsRef.current = animate(envP, 1, {
        duration: 2.6,
        ease: "linear",
      });
    }, 150);

    // Flap z-index switches behind cards at open = 0.505 (~0.62s)
    const tFlap = window.setTimeout(() => setFlapBehind(true), 620);
    // Cards z-index promotes above front pocket as they clear the mouth (~1.18s)
    const tRelease = window.setTimeout(() => setCardsReleased(true), 1180);
    // Launch forward at a constant, slightly brisker linear speed as the bundle pops out
    const tFly = window.setTimeout(() => {
      setShowTitle(true);
      controlsRef.current = animate(rawProgress, [0, 1], {
        duration: 6.8,
        ease: "linear",
      });
    }, 1300);
    const tGone = window.setTimeout(() => setEnvGone(true), 2700);

    return () => {
      window.clearTimeout(tStart);
      window.clearTimeout(tFlap);
      window.clearTimeout(tRelease);
      window.clearTimeout(tFly);
      window.clearTimeout(tGone);
      bundleControlsRef.current?.stop();
      controlsRef.current?.stop();
    };
  }, [envP, rawProgress, reduce]);

  const pointer = useCameraParallax(!reduce);

  const scrollToGrid = () => {
    const gridEl = document.getElementById("portfolio-grid");
    if (gridEl) {
      gridEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <div
      className="relative w-full h-[100svh] min-h-[600px] overflow-hidden bg-[#FAF7F2] text-[#1A1A1A] select-none flex items-center justify-center"
      style={{
        perspective: stage.isMobile ? "900px" : "1200px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Subtle Luxury Pattern & Ambient Gold Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#C9A84C_1px,transparent_1px)] [background-size:32px_32px] opacity-20 [mask-image:radial-gradient(ellipse_70%_70%_at_50%_50%,#000_50%,transparent_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(201,168,76,0.12)_0%,transparent_75%)]" />

      {/* Depth Ring Guides with Antique Gold Accent */}
      <div className="pointer-events-none absolute h-[46vmin] w-[46vmin] rounded-full border border-[#C9A84C]/20" />
      <div className="pointer-events-none absolute h-[72vmin] w-[72vmin] rounded-full border border-dashed border-[#C9A84C]/25" />

      {/* Central Anchor Typography with Folder Name (hidden while envelope is closed/opening, fades in as envelope exits) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 16 }}
        animate={{
          opacity: showTitle ? 1 : 0,
          scale: showTitle ? 1 : 0.92,
          y: showTitle ? 0 : 16,
        }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none z-0 flex flex-col items-center text-center px-6 max-w-2xl"
      >
        <p className="text-xs font-sans uppercase tracking-[0.25em] text-[#C9A84C] font-semibold mb-3">
          {eyebrow}
        </p>
        <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-serif font-bold tracking-tight leading-[0.95] text-[#1A1A1A]">
          {folderName}
        </h1>
        <p className="mt-4 max-w-[42ch] text-xs sm:text-sm font-sans text-[#6B6B6B] leading-relaxed">
          {description}
        </p>
      </motion.div>

      {/* Luxury Envelope Sibling Layers (Le Invite exact motion, no ribbon) */}
      {!envGone && (
        <>
          {/* Table Shadow */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[56%] w-[640px] h-[350px] rounded-[35%] blur-[28px]"
            style={{
              zIndex: 0,
              background: "rgba(135, 124, 97, 0.26)",
              transform: envShadowTransform,
              opacity: envShadowOpacity,
            }}
          />

          {/* Envelope Back (zIndex 1 - behind cards) */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[56%] w-[680px] h-[440px]"
            style={{
              zIndex: 1,
              transform: envTransform,
              opacity: envOpacity,
              filter: "drop-shadow(1px 3px 2px #50433024) drop-shadow(16px 25px 22px #53442b18)",
            }}
          >
            <div
              className="absolute inset-0 rounded-[3px]"
              style={{
                background: "linear-gradient(120deg, #e4ddca, #d8cdb6 100%)",
                boxShadow: "inset 0 1px 1px #fff9e6, inset 0 -1px 2px #93816944",
              }}
            />
            <div
              className="absolute inset-[5px] bottom-[1px] rounded-[2px]"
              style={{
                background:
                  "repeating-linear-gradient(90deg, transparent 0 3px, #877d6810 3px 4px), linear-gradient(120deg, #c8c1a9, #d7d0ba 64%, #c0b69d)",
                boxShadow: "inset 0 4px 7px #59493421",
              }}
            />
            <div
              className="absolute top-[1px] left-[3px] right-[3px] h-[3px] rounded-[2px]"
              style={{ background: "linear-gradient(#998d7170, #e8dfc9)" }}
            />
          </motion.div>

          {/* Envelope Flap (zIndex 6 when closed, switches to 1 behind cards when opened) */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[56%] w-[680px] h-[440px]"
            style={{
              zIndex: flapBehind ? 1 : 6,
              perspective: "1300px",
              transform: envTransform,
              opacity: envOpacity,
              filter: "drop-shadow(0 3px 2px #71624523)",
            }}
          >
            <motion.div
              className="absolute top-0 left-0 w-[680px] h-[275px] origin-top"
              style={{
                transformStyle: "preserve-3d",
                transform: flapTransform,
              }}
            >
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 53% 96%, 51% 98.3%, 49% 98.3%, 47% 96%)",
                  background: "#f4f0e5",
                  borderTop: "1px solid #fffdf4",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  clipPath: "polygon(0 0, 100% 0, 53% 96%, 51% 98.3%, 49% 98.3%, 47% 96%)",
                  background: "linear-gradient(180deg, #c5baa1, #e8dfc9 68%)",
                  boxShadow: "inset 0 2px 4px #56493030",
                  transform: "rotateY(180deg)",
                  backfaceVisibility: "hidden",
                  WebkitBackfaceVisibility: "hidden",
                }}
              />
            </motion.div>
          </motion.div>

          {/* Envelope Front Pocket (zIndex 4 - in front of cards while inside, behind cards once extracted) */}
          <motion.div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-[56%] w-[680px] h-[440px] overflow-hidden rounded-[3px]"
            style={{
              zIndex: 4,
              transform: envTransform,
              opacity: envOpacity,
              filter: "drop-shadow(0 1px .5px #604c2c17)",
            }}
          >
            <div
              className="absolute inset-0"
              style={{
                clipPath: "polygon(0 0, 55% 60%, 0 100%)",
                background: "linear-gradient(100deg, #e9e4d7, #ece7da)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                clipPath: "polygon(100% 0, 45% 60%, 100% 100%)",
                background: "linear-gradient(260deg, #f1ece0, #ece7db)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                clipPath:
                  "polygon(0 100%, 0 97.5%, 45.4% 48%, 47% 46.5%, 49% 45.7%, 51% 45.7%, 53% 46.5%, 54.6% 48%, 100% 97.5%, 100% 100%)",
                background: "#85765b",
                opacity: 0.07,
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                clipPath:
                  "polygon(0 100%, 0 99%, 45.4% 49.5%, 47% 48%, 49% 47.2%, 51% 47.2%, 53% 48%, 54.6% 49.5%, 100% 99%, 100% 100%)",
                background: "#f1ecdf",
                boxShadow: "inset 0 -1px 0 #cfc6b5",
              }}
            />
            <svg className="absolute inset-0 w-full h-full opacity-35" viewBox="0 0 680 440" fill="none">
              <path d="M1 438 309 218Q340 199 371 218L679 438" stroke="#fffdf7" strokeOpacity=".8" />
              <path d="M1 435 309 215Q340 196 371 215L679 435" stroke="#87745b" strokeOpacity=".16" />
            </svg>
            <div className="absolute bottom-8 left-0 right-0 flex flex-col items-center text-center px-4">
              <span className="text-[11px] font-sans uppercase tracking-[0.24em] text-[#C9A84C] font-semibold mb-1">
                {eyebrow}
              </span>
              <span className="text-2xl font-serif font-semibold text-[#3c3a32] tracking-tight">
                {folderName}
              </span>
            </div>
          </motion.div>
        </>
      )}

      {/* Scroll Prompt to View Gallery Below */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.6 }}
        onClick={scrollToGrid}
        className="pointer-events-auto absolute bottom-8 z-20 flex flex-col items-center gap-2 text-xs font-sans uppercase tracking-[0.25em] text-[#C9A84C] cursor-pointer hover:opacity-80 transition-opacity"
      >
        <span>Scroll to View Gallery</span>
        <div className="h-6 w-px bg-gradient-to-b from-[#C9A84C] to-transparent animate-pulse" />
      </motion.div>

      {/* 3D Z-Space Plane with Flying Cards (zIndex 2 inside pocket -> zIndex 7 once extracted) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          transformStyle: "preserve-3d",
          zIndex: cardsReleased ? 7 : 2,
        }}
      >
        {tunnelCards.map((card, i) => (
          <TunnelCard
            key={i}
            card={card}
            progress={rawProgress}
            bundle={envP}
            pointer={pointer}
            total={tunnelCards.length}
            stage={stage}
            onCardClick={onCardClick}
          />
        ))}
      </div>
    </div>
  );
}

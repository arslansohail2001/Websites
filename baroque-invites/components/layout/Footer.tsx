"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { Mail, Phone, ArrowUp } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Facebook, Instagram } from "@/components/ui/Icons";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

const FOOTER_STYLES = `
@keyframes bf-breathe {
  0% { transform: translate(-50%, -50%) scale(1); opacity: 0.45; }
  100% { transform: translate(-50%, -50%) scale(1.12); opacity: 0.85; }
}
.bf-breathe {
  animation: bf-breathe 8s ease-in-out infinite alternate;
}
.bf-bg-grid {
  background-size: 60px 60px;
  background-image:
    linear-gradient(to right, rgba(201, 168, 76, 0.05) 1px, transparent 1px),
    linear-gradient(to bottom, rgba(201, 168, 76, 0.05) 1px, transparent 1px);
  mask-image: linear-gradient(to bottom, transparent, black 30%, black 70%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, transparent, black 30%, black 70%, transparent);
}
.bf-giant-text {
  font-size: 20vw;
  line-height: 0.78;
  font-weight: 900;
  letter-spacing: -0.05em;
  color: transparent;
  -webkit-text-stroke: 1px rgba(201, 168, 76, 0.08);
  background: linear-gradient(180deg, rgba(201, 168, 76, 0.12) 0%, transparent 65%);
  -webkit-background-clip: text;
  background-clip: text;
}
.bf-glass-pill {
  background: linear-gradient(145deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%);
  border: 1px solid rgba(201, 168, 76, 0.22);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  transition: border-color 0.35s ease, background 0.35s ease;
}
.bf-glass-pill:hover {
  background: linear-gradient(145deg, rgba(201, 168, 76, 0.14) 0%, rgba(201, 168, 76, 0.04) 100%);
  border-color: rgba(201, 168, 76, 0.55);
}
`;

export default function Footer() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const giantTextRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !wrapperRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        giantTextRef.current,
        { y: "8vh", scale: 0.85, opacity: 0 },
        {
          y: "0vh",
          scale: 1,
          opacity: 1,
          ease: "power1.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 85%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );

      gsap.fromTo(
        [contentRef.current, linksRef.current],
        { y: 40, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          stagger: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: wrapperRef.current,
            start: "top 65%",
            end: "bottom bottom",
            scrub: 1,
          },
        }
      );
    }, wrapperRef);

    return () => ctx.revert();
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FOOTER_STYLES }} />

      {/* Curtain Reveal Wrapper */}
      <div
        ref={wrapperRef}
        className="relative h-[500px] md:h-[540px] w-full"
        style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
      >
        <footer className="fixed bottom-0 left-0 flex h-[500px] md:h-[540px] w-full flex-col justify-between overflow-hidden bg-[#0F0F0F] text-white px-6 md:px-12 py-10">
          {/* Ambient Gold Aurora & Grid Background */}
          <div
            className="bf-breathe pointer-events-none absolute left-1/2 top-1/2 h-[55vh] w-[75vw] rounded-[50%] blur-[90px] z-0"
            style={{
              background:
                "radial-gradient(circle at 50% 50%, rgba(201, 168, 76, 0.14) 0%, rgba(201, 168, 76, 0.04) 45%, transparent 72%)",
            }}
          />
          <div className="bf-bg-grid pointer-events-none absolute inset-0 z-0" />

          {/* Giant Parallax Watermark */}
          <div
            ref={giantTextRef}
            className="bf-giant-text pointer-events-none select-none absolute -bottom-[3vh] left-1/2 -translate-x-1/2 whitespace-nowrap z-0 font-serif"
          >
            BAROQUE
          </div>

          {/* Center Content */}
          <div
            ref={contentRef}
            className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 text-center max-w-4xl mx-auto"
          >
            <Link href="#top" className="inline-block transition-transform hover:scale-105">
              <Image
                src="/logo/footer.png"
                alt="Baroque Invites"
                width={180}
                height={100}
                className="h-16 md:h-20 w-auto object-contain"
              />
            </Link>

            <p className="font-serif italic text-white/95 text-2xl md:text-3xl tracking-tight">
              Crafting Timeless Stories
            </p>

            {/* Contact & Social Pills */}
            <div ref={linksRef} className="flex flex-col items-center gap-5 mt-2">
              <div className="flex flex-wrap justify-center gap-3">
                <a
                  href="tel:+923177474736"
                  className="bf-glass-pill px-5 py-2.5 rounded-full text-xs md:text-sm text-white/85 hover:text-[#C9A84C] flex items-center gap-2"
                >
                  <Phone size={14} className="text-[#C9A84C]" />
                  <span>+92 317 7474 736</span>
                </a>
                <a
                  href="mailto:hello@baroqueinvites.com"
                  className="bf-glass-pill px-5 py-2.5 rounded-full text-xs md:text-sm text-white/85 hover:text-[#C9A84C] flex items-center gap-2"
                >
                  <Mail size={14} className="text-[#C9A84C]" />
                  <span>hello@baroqueinvites.com</span>
                </a>
              </div>

              <div className="flex gap-4 items-center">
                <a
                  href="https://facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bf-glass-pill w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-[#C9A84C]"
                  aria-label="Facebook"
                >
                  <Facebook size={18} />
                </a>
                <a
                  href="https://instagram.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bf-glass-pill w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-[#C9A84C]"
                  aria-label="Instagram"
                >
                  <Instagram size={18} />
                </a>
                <a
                  href="https://tiktok.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bf-glass-pill w-10 h-10 rounded-full flex items-center justify-center text-white/70 hover:text-[#C9A84C]"
                  aria-label="TikTok"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.69a8.14 8.14 0 004.77 1.52V6.76a4.85 4.85 0 01-1-.07z" />
                  </svg>
                </a>
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div className="relative z-20 flex flex-col sm:flex-row items-center justify-between w-full max-w-5xl mx-auto gap-3 text-[#6B6B6B] text-xs font-light pt-4 border-t border-[#C9A84C]/15">
            <span>© 2026 Baroque Invites. All rights reserved.</span>
            <div className="flex items-center gap-4">
              <Link href="/privacy-policy" className="hover:text-[#C9A84C] transition-colors">
                Privacy Policy
              </Link>
              <button
                type="button"
                onClick={scrollToTop}
                aria-label="Back to top"
                className="bf-glass-pill w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-[#C9A84C] cursor-pointer"
              >
                <ArrowUp size={15} />
              </button>
            </div>
          </div>
        </footer>
      </div>
    </>
  );
}

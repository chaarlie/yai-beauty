"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { preload } from "react-dom";
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { GalleryChapter, GalleryPhoto } from "@/lib/content";
import type { Dictionary } from "@/lib/dictionaries";
import { SocialIcon } from "./social-icon";

type Props = {
  photos: GalleryPhoto[];
  copy: Dictionary["gallery"];
  instagram: { url: string; handle: string };
};

type Filter = "all" | GalleryChapter;

const CHAPTERS: GalleryChapter[] = ["cabina", "detalles", "balcon"];

/** The viewer's counter keeps two digits: 07 / 23. */
const twoDigits = (n: number) => String(n).padStart(2, "0");

/**
 * The gallery's working parts: chapter filters, the grid of 480px copies, and a
 * full-screen viewer for the original photos. The viewer is a native modal
 * <dialog>, so it opens above the sticky header and the WhatsApp button, keeps
 * focus inside, closes on Escape and hands focus back to the photo that opened
 * it. Arrow keys, the arrow buttons and a sideways swipe move between photos.
 */
export function GalleryGrid({ photos, copy, instagram }: Props) {
  const reduce = useReducedMotion();
  const [filter, setFilter] = useState<Filter>("all");
  const [hovered, setHovered] = useState<Filter | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);

  const shown = useMemo(
    () => (filter === "all" ? photos : photos.filter((photo) => photo.chapter === filter)),
    [filter, photos],
  );
  const current = open === null ? null : shown[open];
  const index = open ?? 0;

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (open === null) {
      if (el.open) el.close();
      return;
    }
    if (!el.open) el.showModal();
    // When the thumbnail strip is wider than the screen, keep the current one in view.
    strip.current?.querySelector('[aria-current="true"]')?.scrollIntoView({ block: "nearest", inline: "center" });
    // The photos either side start loading before anyone asks for them.
    preload(shown[(open + 1) % shown.length].src, { as: "image" });
    preload(shown[(open - 1 + shown.length) % shown.length].src, { as: "image" });
  }, [open, shown]);

  function step(by: number) {
    setOpen((i) => (i === null ? null : (i + by + shown.length) % shown.length));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowLeft") step(-1);
    if (event.key === "ArrowRight") step(1);
  }

  // A sideways swipe on the photo turns to the next one; an upward drag still scrolls.
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    swipeStart.current = { x: event.clientX, y: event.clientY };
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    const start = swipeStart.current;
    swipeStart.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(event.clientY - start.y)) step(dx < 0 ? 1 : -1);
  }

  const filters: { id: Filter; label: string; count: number }[] = [
    { id: "all", label: copy.all, count: photos.length },
    ...CHAPTERS.map((id) => ({
      id,
      label: copy.chapters[id],
      count: photos.filter((photo) => photo.chapter === id).length,
    })),
  ];

  return (
    <>
      {/* Styled like the header nav (primary-nav.tsx): the same type and colors,
          and one clay underline that slides to the tab under the cursor, then
          back to the chosen one when the cursor leaves. */}
      <div
        role="group"
        aria-label={copy.filterLabel}
        onMouseLeave={() => setHovered(null)}
        className="mt-7 flex gap-5 overflow-x-auto [scrollbar-width:none] lg:mt-10 lg:gap-7 [&::-webkit-scrollbar]:hidden"
      >
        {filters
          .filter(({ count }) => count > 0)
          .map(({ id, label, count }) => {
            const isOn = (hovered ?? filter) === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={id === filter}
                onClick={() => setFilter(id)}
                onMouseEnter={() => setHovered(id)}
                className={`t-nav relative inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap transition-colors duration-200 ${
                  isOn ? "text-ink" : "text-secondary"
                }`}
              >
                {label}
                <span className="text-[11px] tracking-[0.18em] text-eyebrow">{count}</span>
                {isOn ? (
                  <motion.span
                    layoutId="gallery-filter-underline"
                    className="absolute right-0 bottom-2 left-0 h-[2px] bg-clay"
                    transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                  />
                ) : null}
              </button>
            );
          })}
      </div>

      <ul className="mt-5 grid grid-cols-3 gap-1.5 md:grid-cols-4 md:gap-2.5 lg:mt-8 lg:grid-cols-6 lg:gap-3">
        {shown.map((photo, i) => (
          <li key={photo.src}>
            <button
              type="button"
              aria-haspopup="dialog"
              onClick={() => setOpen(i)}
              className="group relative block aspect-2/3 w-full cursor-zoom-in overflow-hidden bg-blush-300"
            >
              <Image
                src={photo.thumb}
                alt={photo.alt}
                fill
                sizes="(min-width: 1024px) 16vw, (min-width: 768px) 25vw, 33vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
              />
            </button>
          </li>
        ))}
        <li>
          {/* overflow-hidden: whatever the text, the cell keeps the photos' size. */}
          <a
            href={instagram.url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex aspect-2/3 flex-col justify-between overflow-hidden bg-ink p-3 text-cream transition-colors hover:bg-ink-raised hover:text-cream md:p-4.5"
          >
            <SocialIcon name="instagram" />
            <span className="min-w-0">
              <span className="block font-display text-[17px] leading-[1.12] font-light md:text-[22px] lg:text-[24px]">
                {copy.instagram}
              </span>
              {/* The handle shows once the cells are wide enough, and shortens with
                  an ellipsis rather than running past the cell's edge. */}
              <span className="mt-2.5 hidden min-w-0 items-center gap-1.5 text-[11px] tracking-[0.12em] text-on-dark-intro xl:flex">
                <span className="truncate">{instagram.handle}</span>
                <span aria-hidden="true">↗</span>
              </span>
            </span>
          </a>
        </li>
      </ul>

      <dialog
        ref={dialog}
        aria-label={copy.viewerLabel}
        onClose={() => setOpen(null)}
        onKeyDown={onKeyDown}
        className="gallery-viewer m-0 size-full max-h-none max-w-none overflow-y-auto border-0 bg-ink p-0 text-cream backdrop:bg-ink"
      >
        {current ? (
          // Four rows that always fit the screen: the bar, the photo, its caption
          // and the controls. The photo takes whatever height the others leave,
          // so a longer caption shrinks it a little instead of pushing the viewer
          // past the bottom of the screen.
          <div className="grid h-full grid-rows-[auto_minmax(0,1fr)_auto_auto]">
            <div className="flex items-center justify-between gap-4 py-2 pr-2 pl-5 md:px-8 md:py-4.5">
              <p className="flex items-baseline gap-3.5">
                <span className="font-display text-[22px] tracking-[0.02em] md:text-[24px]">
                  {twoDigits(index + 1)} / {twoDigits(shown.length)}
                </span>
                <span className="t-label text-on-dark-label">{copy.chapters[current.chapter]}</span>
              </p>
              <button
                type="button"
                onClick={() => setOpen(null)}
                className="t-button-sm inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2.5 px-1.5 text-cream"
              >
                <span className="sr-only md:not-sr-only">{copy.close}</span>
                <Icon d={CLOSE} />
              </button>
            </div>

            <div
              onPointerDown={onPointerDown}
              onPointerUp={onPointerUp}
              className="flex min-h-0 touch-pan-y items-center justify-center md:gap-12 md:px-8"
            >
              <button type="button" aria-label={copy.previous} onClick={() => step(-1)} className={`${ROUND} hidden md:grid`}>
                <Icon d={PREVIOUS} />
              </button>
              <div className="flex h-full min-h-0 min-w-0 flex-1 items-center justify-center">
                {/* The caption below says what the photo shows, and is announced as it changes. */}
                <Image
                  src={current.src}
                  alt=""
                  width={1024}
                  height={1536}
                  className="block h-auto max-h-full w-auto max-w-full bg-ink-raised"
                />
              </div>
              <button type="button" aria-label={copy.next} onClick={() => step(1)} className={`${ROUND} hidden md:grid`}>
                <Icon d={NEXT} />
              </button>
            </div>

            {/* Two lines are always kept for the caption, so the photo stays the same
                size whether the caption is short or long. */}
            <div className="px-5 pt-4 md:px-6 md:pt-4.5">
              <p
                aria-live="polite"
                className="mx-auto line-clamp-3 min-h-[2.6em] max-w-[560px] font-display text-[19px] leading-[1.3] font-light md:line-clamp-2 md:text-center md:text-[21px]"
              >
                {current.alt}
              </p>
            </div>

            <div>
              {/* On a phone: arrows either side of how far through the photos you are. */}
              <div className="flex items-center gap-4 px-5 pt-4 pb-6 md:hidden">
                <button type="button" aria-label={copy.previous} onClick={() => step(-1)} className={`${ROUND} grid`}>
                  <Icon d={PREVIOUS} />
                </button>
                <div aria-hidden="true" className="h-px flex-1 bg-rule-dark">
                  <div
                    className="h-px bg-cream transition-[width] duration-300"
                    style={{ width: `${((index + 1) / shown.length) * 100}%` }}
                  />
                </div>
                <button type="button" aria-label={copy.next} onClick={() => step(1)} className={`${ROUND} grid`}>
                  <Icon d={NEXT} />
                </button>
              </div>

              {/* On a wider screen: every photo as a thumbnail, to jump straight to
                  one. Narrower than the strip, it scrolls sideways, starting from
                  the first photo, with no scrollbar adding space underneath. */}
              <div
                ref={strip}
                className="hidden overflow-x-auto px-8 pt-4.5 pb-6.5 [scrollbar-width:none] md:block [&::-webkit-scrollbar]:hidden"
              >
                <div className="mx-auto flex w-max gap-2">
                  {shown.map((photo, i) => (
                    <button
                      key={photo.src}
                      type="button"
                      aria-label={copy.goTo.replace("{n}", String(i + 1)).replace("{total}", String(shown.length))}
                      aria-current={i === index ? "true" : undefined}
                      onClick={() => setOpen(i)}
                      className={`relative h-15 w-10 shrink-0 cursor-pointer overflow-hidden bg-ink-raised transition-opacity ${
                        i === index ? "opacity-100 ring-1 ring-cream ring-offset-2 ring-offset-ink" : "opacity-45 hover:opacity-80"
                      }`}
                    >
                      <Image src={photo.thumb} alt="" fill sizes="40px" className="object-cover" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </>
  );
}

const ROUND =
  "size-12 shrink-0 cursor-pointer place-items-center rounded-full border border-on-dark-field text-cream transition-colors hover:bg-cream/8 md:size-14";
const CLOSE = "M6 6l12 12M18 6 6 18";
const PREVIOUS = "m15 5-7 7 7 7";
const NEXT = "m9 5 7 7-7 7";

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} />
    </svg>
  );
}

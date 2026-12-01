import type { Business, GalleryPhoto } from "@/lib/content";
import type { Dictionary } from "@/lib/dictionaries";
import { GalleryGrid } from "./gallery-grid";

type Props = {
  photos: GalleryPhoto[];
  business: Business;
  dict: Dictionary;
};

/**
 * The studio itself — the treatment room, its details and the balcony over the
 * beach — between Yai's story and the first visit. It isn't in the nav: it reads
 * as part of getting to know her. The grid's last cell leads on to Instagram.
 */
export function Gallery({ photos, business, dict }: Props) {
  const copy = dict.gallery;

  return (
    <section id="galeria" aria-labelledby="galeria-titulo" className="section-x py-14 lg:py-22">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="reveal t-eyebrow eyebrow-rule">{copy.eyebrow}</p>
          <h2 id="galeria-titulo" className="reveal t-section-title mt-4">
            {copy.heading}
          </h2>
        </div>
        <p className="reveal max-w-[340px] text-[14px] leading-[1.65] text-muted">{copy.intro}</p>
      </div>

      <GalleryGrid photos={photos} copy={copy} instagram={{ url: business.instagramUrl, handle: business.instagram }} />
    </section>
  );
}

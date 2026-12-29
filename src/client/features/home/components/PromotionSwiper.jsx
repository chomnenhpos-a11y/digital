import React from "react";
import { ArrowRight, Percent } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Pagination } from "swiper/modules";

import "swiper/css";
import "swiper/css/pagination";

import Button from "../../../components/common/Button";
import {
  normalizeBannerImage,
  resolveBannerImageUrl,
} from "../../../../services/slideService";

const SLIDE_CONTAINER_CLASS =
  "relative h-[200px] sm:h-[240px] md:h-[280px] lg:h-[320px] w-full overflow-hidden rounded-xl text-white";

export default function PromotionSwiper({ slides = [], onShopClick }) {
  if (!slides.length) {
    return null;
  }

  return (
    <Swiper
      spaceBetween={20}
      autoplay={{
        delay: 3000,
        disableOnInteraction: false,
      }}
      pagination={{
        clickable: true,
      }}
      modules={[Autoplay, Pagination]}
      className="w-full [&_.swiper-pagination]:!bottom-3 [&_.swiper-pagination-bullet]:bg-white/70 [&_.swiper-pagination-bullet-active]:!bg-white"
    >
      {slides.map((slide) => {
        const bannerImage = normalizeBannerImage(slide.banner_image);
        const hasBannerImage = Boolean(bannerImage);
        const bannerImageUrl = hasBannerImage
          ? resolveBannerImageUrl(bannerImage)
          : "";
        const backgroundColor =
          slide.backgroundColor ||
          "linear-gradient(to bottom right, #7f1d1d, #991b1b)";

        const hasOverlayContent = Boolean(
          slide.tag ||
            slide.title ||
            slide.description ||
            slide.ctaText ||
            slide.discountPercentage > 0
        );

        return (
          <SwiperSlide key={slide.id}>
            <div
              style={hasBannerImage ? undefined : { background: backgroundColor }}
              className={SLIDE_CONTAINER_CLASS}
            >
              {hasBannerImage ? (
                <>
                  <img
                    src={bannerImageUrl}
                    alt={slide.title || "Promotion banner"}
                    loading="eager"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover object-center select-none"
                  />
                  {hasOverlayContent && (
                    <div className="absolute inset-0 bg-black/25" />
                  )}
                </>
              ) : (
                <div className="absolute -right-16 -top-16 w-64 h-64 bg-white/10 rounded" />
              )}

              {hasOverlayContent && (
                <div className="relative z-10 h-full w-full flex flex-col justify-center p-4 sm:p-6 md:p-10">
                  {slide.discountPercentage > 0 && (
                    <div className="absolute top-3 right-3 sm:top-5 sm:right-5 md:top-8 md:right-8">
                      <div className="relative flex flex-col items-center justify-center w-12 h-12 sm:w-16 sm:h-16 md:w-24 md:h-24 rounded bg-white dark:!bg-white text-red-600 dark:!text-[#ff0000] shadow-xl rotate-6">
                        <span className="flex text-sm sm:text-xl md:text-3xl font-extrabold leading-none">
                          {slide.discountPercentage}
                          <Percent
                            className="w-[0.7em] h-[0.7em]"
                            strokeWidth={3}
                          />
                        </span>

                        <span className="text-[10px] md:text-xs font-bold uppercase">
                          OFF
                        </span>
                      </div>
                    </div>
                  )}

                  {slide.tag && (
                    <span className="inline-block w-fit bg-white/15 text-[11px] sm:text-xs font-medium px-2.5 py-0.5 sm:px-3 sm:py-1 rounded mb-2 sm:mb-3 md:mb-4">
                      {slide.tag}
                    </span>
                  )}

                  {slide.title && (
                    <h2 className="text-base sm:text-2xl md:text-3xl font-bold max-w-xl pr-14 sm:pr-20 md:pr-28 line-clamp-2 leading-tight">
                      {slide.title}
                    </h2>
                  )}

                  {slide.description && (
                    <p className="mt-1 sm:mt-2 text-xs sm:text-sm text-white/85 max-w-md leading-khmer line-clamp-2">
                      {slide.description}
                    </p>
                  )}

                  {slide.ctaText && (
                    <Button
                      onClick={() => onShopClick?.(slide)}
                      variant="white"
                      className="
                        mt-3 sm:mt-4 md:mt-6
                        w-fit
                        flex items-center gap-2
                        rounded
                        text-xs sm:text-sm md:text-base
                        py-1.5 px-3 sm:py-2 sm:px-4
                        font-semibold
                        dark:!bg-white
                        dark:!text-[#d30023]
                        transition-transform
                        duration-300
                        hover:scale-105
                      "
                    >
                      {slide.ctaText}

                      <ArrowRight size={15} />
                    </Button>
                  )}
                </div>
              )}
            </div>
          </SwiperSlide>
        );
      })}
    </Swiper>
  );
}

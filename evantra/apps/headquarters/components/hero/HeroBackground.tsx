"use client";

import Image from "next/image";

import { motion } from "framer-motion";

/**
 * Hero background.
 *
 * Performance notes — this component
 * used to be the biggest single cause of
 * the headquarters lagging on mid-range
 * phones and older laptops:
 *
 *   • The photograph was applied as a CSS
 *     `background-image`, so it bypassed
 *     the image optimizer completely and
 *     every visitor downloaded the full
 *     ~2.5 MB original before the hero
 *     could paint.
 *
 *   • Three 380–700 px circles were
 *     rendered with `blur(120px–180px)`.
 *     On a low-end GPU a blur that large is
 *     rasterised on the CPU every time the
 *     element moves, which it did
 *     continuously.
 *
 *   • The moving light sweep animated
 *     `x` inside a blurred element, forcing
 *     that same re-rasterisation on every
 *     frame, forever.
 *
 * The image is now a `next/image` element
 * with an explicit responsive `sizes`, so
 * the browser receives a correctly sized
 * AVIF/WebP instead of a 2.5 MB master,
 * and it is marked priority because it is
 * the largest contentful paint.
 *
 * The decorative glows keep their look
 * but are rendered as static radial
 * gradients — a gradient with a soft
 * falloff is visually almost identical to
 * a blurred circle at these opacities and
 * costs nothing to composite. The light
 * sweep now translates an unblurred
 * gradient instead of re-rasterising a
 * blurred one.
 */
export default function HeroBackground() {
  return (
    <motion.div
      aria-hidden="true"
      initial={{ scale: 1.01 }}
      animate={{
        scale: 1.03,
        x: [-8, 8, -8],
      }}
      transition={{
        scale: {
          duration: 30,
          repeat: Infinity,
          repeatType: "reverse",
          ease: "easeInOut",
        },
        x: {
          duration: 45,
          repeat: Infinity,
          repeatType: "reverse",
          ease: "easeInOut",
        },
      }}
      className="absolute inset-0 overflow-hidden"
    >
      {/* Headquarters Image */}

      <div className="absolute inset-0">
        <Image
          src="/images/hero/headquarters-campus.webp"
          alt=""
          fill
          priority
          fetchPriority="high"
          quality={75}
          sizes="100vw"
          className="object-cover object-[68%_center]"
        />
      </div>

      {/* Main Left Overlay */}

      <div
        className="
          absolute
          inset-0

          bg-gradient-to-r

          from-[#06131F]/55

          via-[#06131F]/18

          to-transparent
        "
      />

      {/* Top Fade */}

      <div
        className="
          absolute
          inset-x-0
          top-0

          h-44

          bg-gradient-to-b

          from-[#06131F]/65

          via-[#06131F]/25

          to-transparent
        "
      />

      {/* Bottom Fade */}

      <div
        className="
          absolute
          inset-x-0
          bottom-0

          h-56

          bg-gradient-to-t

          from-[#06131F]/70

          via-[#06131F]/25

          to-transparent
        "
      />

      {/* Warm Gold Light — static gradient, no blur filter */}

      <div
        className="
          absolute

          right-[-180px]
          top-[-60px]

          h-[700px]
          w-[700px]

          bg-[radial-gradient(circle,rgba(214,164,58,.16),transparent_70%)]
        "
      />

      {/* Engineering Blue Glow */}

      <div
        className="
          absolute

          left-[-200px]
          bottom-[-120px]

          h-[520px]
          w-[520px]

          bg-[radial-gradient(circle,rgba(11,79,140,.14),transparent_70%)]
        "
      />

      {/* Soft Sun Glow */}

      <div
        className="
          absolute

          right-[18%]
          top-[12%]

          h-[380px]
          w-[380px]

          bg-[radial-gradient(circle,rgba(255,215,122,.13),transparent_70%)]
        "
      />

      {/* Cinematic Vignette */}

      <div
        className="
          absolute
          inset-0

          shadow-[inset_0_0_180px_rgba(0,0,0,0.18)]
        "
      />

      {/*
       * Moving Light Sweep.
       *
       * The blur is gone: translating a
       * blurred 16rem band makes the browser
       * re-rasterise the blur on the CPU every
       * frame. A multi-stop gradient gives the
       * same soft edge for free and animates
       * on the compositor.
       */}
      <motion.div
        initial={{ x: "-30%" }}
        animate={{ x: "130%" }}
        transition={{
          duration: 16,
          repeat: Infinity,
          repeatDelay: 8,
          ease: "linear",
        }}
        className="
          absolute

          inset-y-0

          w-64

          rotate-12

          bg-gradient-to-r

          from-transparent

          via-white/[0.07]

          to-transparent

          will-change-transform
        "
      />
    </motion.div>
  );
}

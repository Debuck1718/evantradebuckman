"use client";

import { motion } from "framer-motion";

export default function ShowcaseBackground() {
  return (
    <>
      {/* ==========================================
          Gradient Mesh
      =========================================== */}

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="
            absolute
            inset-0

            bg-[radial-gradient(circle_at_15%_20%,rgba(11,92,171,0.18),transparent_38%),
                radial-gradient(circle_at_85%_15%,rgba(193,138,45,0.12),transparent_30%),
                radial-gradient(circle_at_50%_90%,rgba(11,92,171,0.10),transparent_42%)]
          "
        />
      </div>

      {/* ==========================================
          Engineering Grid
      =========================================== */}

      <div
        className="
          absolute
          inset-0

          opacity-[0.035]

          bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)]
          bg-[size:64px_64px]

          pointer-events-none
        "
      />

      {/* ==========================================
          Left Glow

          A blurred orb that also scales and
          fades is re-rasterised on the CPU on
          every frame of a 12-second loop. The
          radial gradient below is
          pixel-equivalent at these opacities
          and composites on the GPU, so the
          animation stays smooth on hardware
          that cannot afford a 140 px blur.
      =========================================== */}

      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.45, 0.65, 0.45],
        }}
        transition={{
          duration: 12,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="
          absolute

          -left-32
          top-20

          h-96
          w-96

          bg-[radial-gradient(circle,hsl(var(--accent)/0.16),transparent_70%)]

          pointer-events-none

          will-change-transform
        "
      />

      {/* ==========================================
          Right Glow
      =========================================== */}

      <motion.div
        animate={{
          scale: [1.08, 0.95, 1.08],
          opacity: [0.35, 0.6, 0.35],
        }}
        transition={{
          duration: 14,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="
          absolute

          -right-40
          bottom-0

          h-[28rem]
          w-[28rem]

          bg-[radial-gradient(circle,rgba(6,182,212,0.14),transparent_70%)]

          pointer-events-none

          will-change-transform
        "
      />

      {/* ==========================================
          Accent Orb

          Large enough (40) that `blur-3xl` is
          already close to a soft radial
          falloff; using the gradient directly
          removes the filter pass altogether.
      =========================================== */}

      <motion.div
        animate={{
          x: "-50%",
          y: [0, -18, 0],
        }}
        transition={{
          y: {
            duration: 8,
            repeat: Infinity,
            ease: "easeInOut",
          },
        }}
        className="
          absolute

          left-1/2
          top-1/3

          h-40
          w-40

          bg-[radial-gradient(circle,rgba(255,255,255,0.10),transparent_70%)]

          pointer-events-none

          will-change-transform
        "
      />
    </>
  );
}
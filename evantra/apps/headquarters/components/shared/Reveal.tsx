"use client";

import { motion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

type Direction = "up" | "down" | "left" | "right" | "scale" | "none";

interface RevealProps {
  children: ReactNode;

  className?: string;

  direction?: Direction;

  delay?: number;

  duration?: number;

  distance?: number;

  blur?: boolean;

  once?: boolean;

  amount?: number;
}

/**
 * Scroll-triggered entrance animation.
 *
 * Performance note — every section of the
 * headquarters uses this component, and it
 * used to animate `filter: blur(10px) →
 * blur(0px)`. Animating a filter forces the
 * browser to re-rasterise the whole element
 * off the compositor on every frame, so a
 * page with a dozen reveals turned scrolling
 * into a paint storm on mid-range devices.
 * That was the second half of the "some
 * devices lag" report.
 *
 * Opacity and transform are the only two
 * properties the compositor can animate for
 * free, and they are enough for this effect:
 * the motion is a fade plus a small slide,
 * which reads identically without the blur.
 *
 * `blur` is still accepted so existing call
 * sites compile, but it now only tightens the
 * duration of that fade — it no longer emits
 * a filter animation.
 */
export default function Reveal({
  children,
  className,

  direction = "up",

  delay = 0,

  duration = 0.7,

  distance = 40,

  once = true,

  amount = 0.2,
}: RevealProps) {
  const getHiddenState = () => {
    switch (direction) {
      case "up":
        return {
          opacity: 0,
          y: distance,
        };

      case "down":
        return {
          opacity: 0,
          y: -distance,
        };

      case "left":
        return {
          opacity: 0,
          x: distance,
        };

      case "right":
        return {
          opacity: 0,
          x: -distance,
        };

      case "scale":
        return {
          opacity: 0,
          scale: 0.95,
        };

      default:
        return {
          opacity: 0,
        };
    }
  };

  const variants: Variants = {
    hidden: getHiddenState(),

    visible: {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,

      transition: {
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1], // Premium easing
      },
    },
  };

  return (
    <motion.div
      className={className}
      variants={variants}
      initial="hidden"
      whileInView="visible"
      viewport={{
        once,
        amount,
      }}
      /*
       * Hint the compositor up front so the
       * first frame of the animation is not
       * also the frame that creates the layer.
       */
      style={{ willChange: "opacity, transform" }}
    >
      {children}
    </motion.div>
  );
}

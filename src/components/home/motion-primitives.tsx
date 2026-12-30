/**
 * Re-exports from the centralized Phase 4 global motion system so all Phase 2
 * homepage imports continue working without duplication.
 */
export {
  HeroEntrance as HeroReveal,
  Reveal as MotionReveal,
  type RevealProps as MotionRevealProps,
} from "@/components/motion/primitives";

import { motion } from "framer-motion";

/**
 * AnimatedIcon — Minimalist icon wrapper with subtle micro-animations
 * 
 * Props:
 * - icon: Lucide icon component
 * - variant: "default" | "hover-nudge" | "hover-tilt" | "pulse"
 * - size: icon size class (e.g., "w-4 h-4")
 * - containerClass: container styling
 * - iconClass: icon-specific styling
 * - strokeWidth: icon stroke width (default: 1.75)
 */
export default function AnimatedIcon({
  icon: Icon,
  variant = "default",
  size = "w-5 h-5",
  containerClass = "w-9 h-9 rounded-lg bg-slate-50 border border-slate-200/80 text-[#1E9FB4]",
  iconClass = "",
  strokeWidth = 1.75,
  ...props
}) {
  
  const variants = {
    // Arrows/chevrons shift right on hover
    "hover-nudge": {
      hover: { x: 2 },
      tap: { scale: 0.92 },
    },
    
    // Bell does a subtle tilt on hover
    "hover-tilt": {
      hover: { rotate: [0, -10, 10, -4, 0] },
      tap: { scale: 0.92 },
    },
    
    // Active status icons breathe/pulse
    pulse: {
      animate: {
        scale: [1, 1.07, 1],
      },
    },
    
    // Default: just tap feedback
    default: {
      tap: { scale: 0.92 },
    },
  };

  const config = variants[variant] || variants.default;

  return (
    <motion.div
      className={`flex items-center justify-center ${containerClass}`}
      whileHover={config.hover}
      whileTap={config.tap}
      animate={config.animate}
      transition={
        variant === "pulse"
          ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
          : variant === "hover-tilt"
          ? { duration: 0.4, ease: "easeOut" }
          : { duration: 0.2, ease: "easeOut" }
      }
      {...props}
    >
      <Icon className={`${size} ${iconClass}`} strokeWidth={strokeWidth} />
    </motion.div>
  );
}

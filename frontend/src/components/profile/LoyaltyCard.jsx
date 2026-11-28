import { motion } from "framer-motion";

export default function LoyaltyCard({ loyaltyData }) {
  const { current, target, isUnlocked } = loyaltyData;
  const percentage = Math.min((current / target) * 100, 100);

  return (
    <div className="pt-5">
      {/* Title */}
      <h3 className="text-sm font-semibold text-slate-900 mb-3">Loyalty rewards</h3>

      {/* Progress Description */}
      <p className="text-xs text-slate-600 mb-2">
        {current} of {target} orders completed
      </p>

      {/* Progress Bar */}
      <div className="relative w-full h-2 bg-slate-100 rounded-full overflow-hidden mb-4">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, delay: 0.4, ease: "easeOut" }}
          className="h-full bg-teal-500 rounded-full"
        />
      </div>

      {/* Redeem Button */}
      {isUnlocked && (
        <button
          className="w-full px-4 py-2 bg-teal-500 hover:bg-teal-600 text-white text-sm font-semibold rounded-lg transition-colors"
          aria-label="Redeem your reward"
        >
          Redeem reward
        </button>
      )}
    </div>
  );
}

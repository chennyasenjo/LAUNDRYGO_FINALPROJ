import { motion } from "framer-motion";
import { Edit2, MapPin, Calendar, Phone, Mail } from "lucide-react";

export default function ProfileHeader({ user, onEditClick }) {
  // Get initials from name
  const getInitials = (name) => {
    const words = name.trim().split(/\s+/);
    return words
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join("");
  };

  // Format location with proper capitalization
  const formatLocation = (location) => {
    return location
      .split(',')
      .map(part => part.trim().split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
        .join(' ')
      )
      .join(', ');
  };

  return (
    <header className="bg-gradient-to-br from-[#1E9FB4] to-[#178CA0]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
        <div className="flex items-start justify-between gap-4">
          {/* Left: Avatar and Identity */}
          <div className="flex items-center gap-3">
            {/* Avatar */}
            <div className="w-16 h-16 rounded-full bg-white flex items-center justify-center flex-shrink-0">
              <span className="text-xl font-bold text-teal-600">
                {getInitials(user.name)}
              </span>
            </div>

            {/* Identity Block */}
            <div>
              <h1 className="text-xl font-semibold text-white tracking-normal leading-tight mb-1">
                {user.name}
              </h1>
              <div className="flex items-center gap-3 text-white/90 text-xs mb-0.5">
                <div className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" strokeWidth={2} />
                  <span>{formatLocation(user.location)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" strokeWidth={2} />
                  <span>Customer since {user.since}</span>
                </div>
              </div>
              <div className="flex items-center gap-3 text-white/85 text-xs">
                {user.phone && (
                  <div className="flex items-center gap-1">
                    <Phone className="w-3 h-3" strokeWidth={2} />
                    <span>{user.phone}</span>
                  </div>
                )}
                {user.email && (
                  <div className="flex items-center gap-1">
                    <Mail className="w-3 h-3" strokeWidth={2} />
                    <span>{user.email}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Right: Edit Button */}
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onEditClick}
            className="flex items-center gap-2 px-3 py-1.5 bg-transparent border-2 border-white/80 text-white font-semibold text-xs rounded-lg hover:bg-white/10 transition-colors"
            aria-label="Edit profile"
          >
            <Edit2 className="w-3.5 h-3.5" strokeWidth={2} />
            <span>Edit profile</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}

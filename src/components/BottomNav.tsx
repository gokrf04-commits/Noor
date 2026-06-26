import React from "react";
import { Compass, BookOpen, Flame, Compass as QiblaIcon, Award, MessageSquare, BookOpenCheck } from "lucide-react";

interface BottomNavProps {
  currentTab: string;
  setTab: (tab: string) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ currentTab, setTab }) => {
  const navItems = [
    { id: "dashboard", label: "الرئيسة", icon: Compass },
    { id: "quran", label: "القرآن", icon: BookOpen },
    { id: "azkar", label: "الأذكار", icon: BookOpenCheck },
    { id: "tasbeeh", label: "المسبحة", icon: Flame }, // Flame represents active tasbeeh/counts or focus
    { id: "qibla", label: "القبلة", icon: QiblaIcon },
    { id: "library", label: "المكتبة", icon: MessageSquare },
    { id: "profile", label: "المرشد", icon: Award }, // User progress & Badges
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-[#070D14]/90 backdrop-blur-md border-t border-emerald-500/10 px-2 py-1.5 flex justify-around items-center max-w-md mx-auto rounded-t-xl shadow-2xl">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = currentTab === item.id;
        return (
          <button
            key={item.id}
            id={`nav-btn-${item.id}`}
            onClick={() => setTab(item.id)}
            className={`flex flex-col items-center justify-center transition-all duration-300 py-1 px-2.5 rounded-lg ${
              isActive ? "text-amber-400 scale-105" : "text-gray-400 hover:text-gray-200"
            }`}
          >
            <Icon
              className={`w-4 h-4 mb-0.5 transition-transform ${
                isActive ? "stroke-[2px] drop-shadow-[0_0_6px_rgba(245,158,11,0.4)]" : "stroke-[1.5px]"
              }`}
            />
            <span
              className={`font-sans font-medium text-[9px] tracking-tight ${
                isActive ? "text-amber-400" : "text-gray-500"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
export default BottomNav;

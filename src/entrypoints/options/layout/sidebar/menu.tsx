import { useState } from "react";
import { NAV } from "../../utils/nav";

interface MenuProps {
  active: string;
  onNavigate: (id: string) => void;
}

function Menu({ active, onNavigate }: MenuProps) {
  return (
    <nav className="flex-1 px-3 py-2">
      {NAV.map((item) => {
        const Icon = item.icon;
        const isActive = item.id === active;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={[
              "mb-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium outline-none transition-colors",
              "focus-visible:ring-2 focus-visible:ring-violet-500",
              isActive
                ? "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300"
                : "text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800",
            ].join(" ")}
          >
            <Icon className="h-5 w-5" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
}

export default Menu;

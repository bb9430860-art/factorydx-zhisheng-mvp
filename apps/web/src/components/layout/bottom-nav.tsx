"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const tabs = [
  { label: "任务", href: "/production/my-tasks", icon: "📋" },
  { label: "报工", href: "/production/my-tasks", icon: "📸" },
  { label: "我的", href: "/production/my-tasks", icon: "👤" },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-14 border-t bg-white flex items-center justify-around z-50">
      {tabs.map((tab) => {
        const isActive = pathname.startsWith(tab.href.split("?")[0]);
        return (
          <Link
            key={tab.label}
            href={tab.href}
            className={cn(
              "flex flex-col items-center justify-center flex-1 h-full text-xs gap-0.5",
              isActive ? "text-primary" : "text-gray-500"
            )}
          >
            <span className="text-lg">{tab.icon}</span>
            <span>{tab.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

"use client";

import { BottomNav } from "./bottom-nav";

export function MobileWorkerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen pb-14">
      <header className="h-12 border-b flex items-center px-4 bg-white sticky top-0 z-40">
        <h1 className="text-sm font-semibold">至胜标识</h1>
      </header>
      <main className="flex-1 p-4">{children}</main>
      <BottomNav />
    </div>
  );
}

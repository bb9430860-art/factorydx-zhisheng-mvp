"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useAuth } from "@/stores/auth-store";
import { cn } from "@/lib/utils";
import type { MenuNode } from "@/stores/auth-store";

function hasActivePath(item: MenuNode, pathname: string): boolean {
  if (item.path === pathname) return true;
  return item.children?.some((child) => hasActivePath(child, pathname)) ?? false;
}

function MenuItem({
  item,
  level = 0,
  pathname,
}: {
  item: MenuNode;
  level?: number;
  pathname: string;
}) {
  const hasChildren = Boolean(item.children?.length);
  const isActive = item.path ? pathname === item.path : false;
  const containsActive = hasActivePath(item, pathname);
  const [isOpen, setIsOpen] = useState(containsActive);

  useEffect(() => {
    if (containsActive) {
      setIsOpen(true);
    }
  }, [containsActive]);

  const itemPadding = { paddingLeft: `${12 + level * 14}px` };
  const linkClasses = cn(
    "flex min-h-9 items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
    isActive
      ? "bg-primary/10 text-primary font-medium"
      : "text-gray-700 hover:bg-gray-100",
  );

  if (hasChildren) {
    return (
      <div>
        <button
          type="button"
          className={cn(
            "flex min-h-9 w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm transition-colors",
            containsActive
              ? "bg-gray-100 text-gray-900 font-medium"
              : "text-gray-700 hover:bg-gray-100",
          )}
          style={itemPadding}
          aria-expanded={isOpen}
          onClick={() => setIsOpen((current) => !current)}
        >
          <span className={level === 0 ? "font-semibold" : undefined}>
            {item.name}
          </span>
          <ChevronDown
            className={cn(
              "h-4 w-4 shrink-0 text-gray-400 transition-transform",
              isOpen ? "rotate-180" : "",
            )}
          />
        </button>
        {isOpen ? (
          <div className="mt-0.5 space-y-0.5">
            {item.children?.map((child) => (
              <MenuItem
                key={child.id}
                item={child}
                level={level + 1}
                pathname={pathname}
              />
            ))}
          </div>
        ) : null}
      </div>
    );
  }

  return (
    <div>
      {item.path ? (
        <Link
          href={item.path}
          className={linkClasses}
          style={itemPadding}
        >
          {item.name}
        </Link>
      ) : (
        <div
          className="px-3 py-1.5 text-xs font-semibold text-gray-500"
          style={itemPadding}
        >
          {item.name}
        </div>
      )}
    </div>
  );
}

function buildTree(flatMenus: MenuNode[]): MenuNode[] {
  const map = new Map<string, MenuNode>();
  const roots: MenuNode[] = [];

  for (const m of flatMenus) {
    map.set(m.id, { ...m, children: [] });
  }

  for (const m of flatMenus) {
    const node = map.get(m.id)!;
    if (m.parentId && map.has(m.parentId)) {
      map.get(m.parentId)!.children!.push(node);
    } else {
      roots.push(node);
    }
  }

  // Sort by sortOrder
  const sortNodes = (nodes: MenuNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder);
    nodes.forEach((n) => n.children && sortNodes(n.children));
  };
  sortNodes(roots);
  return roots;
}

export function Sidebar() {
  const { menus } = useAuth();
  const pathname = usePathname();
  const tree = useMemo(() => buildTree(menus), [menus]);

  return (
    <aside className="hidden lg:flex lg:flex-col w-60 border-r bg-white min-h-screen">
      <div className="px-4 py-5 border-b">
        <h1 className="text-lg font-bold text-gray-900">至胜标识</h1>
        <p className="text-xs text-gray-500">工厂生产交付管理系统</p>
      </div>
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {tree.map((item) => (
          <MenuItem key={item.id} item={item} pathname={pathname} />
        ))}
      </nav>
    </aside>
  );
}

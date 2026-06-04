"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/stores/auth-store";
import { cn } from "@/lib/utils";
import type { MenuNode } from "@/stores/auth-store";

function MenuItem({ item, level = 0 }: { item: MenuNode; level?: number }) {
  const pathname = usePathname();
  const isActive = item.path ? pathname === item.path : false;

  return (
    <div>
      {item.path ? (
        <Link
          href={item.path}
          className={cn(
            "flex items-center px-3 py-2 text-sm rounded-md transition-colors",
            isActive
              ? "bg-primary/10 text-primary font-medium"
              : "text-gray-700 hover:bg-gray-100"
          )}
          style={{ paddingLeft: `${12 + level * 16}px` }}
        >
          {item.name}
        </Link>
      ) : (
        <div
          className="px-3 py-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wider"
          style={{ paddingLeft: `${12 + level * 16}px` }}
        >
          {item.name}
        </div>
      )}
      {item.children?.map((child: MenuNode) => (
        <MenuItem key={child.id} item={child} level={level + 1} />
      ))}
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
  const tree = buildTree(menus);

  return (
    <aside className="hidden lg:flex lg:flex-col w-60 border-r bg-white min-h-screen">
      <div className="px-4 py-5 border-b">
        <h1 className="text-lg font-bold text-gray-900">至胜标识</h1>
        <p className="text-xs text-gray-500">工厂生产交付管理系统</p>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 space-y-0.5">
        {tree.map((item) => (
          <MenuItem key={item.id} item={item} />
        ))}
      </nav>
    </aside>
  );
}

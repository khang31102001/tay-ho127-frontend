import type { AdminMenuTreeNode } from "@/features/navigation";

/** Route đang active: "/admin" chỉ khớp đúng chính nó, các route khác khớp theo tiền tố. */
export function isRouteActive(route: string | null | undefined, pathname: string) {
  if (!route) return false;
  return route === "/admin" ? pathname === "/admin" : pathname.startsWith(route);
}

/** Node (hoặc con cháu của nó) có route đang active không. */
export function containsActiveRoute(node: AdminMenuTreeNode, pathname: string): boolean {
  if (isRouteActive(node.route, pathname)) return true;
  return node.children.some((child) => containsActiveRoute(child, pathname));
}

/** Route đầu tiên bấm được trong node (chính nó hoặc con đầu tiên có route) — để module không có trang riêng vẫn dẫn được tới đâu đó. */
export function firstRoute(node: AdminMenuTreeNode): string | null {
  if (node.route) return node.route;
  for (const child of node.children) {
    const route = firstRoute(child);
    if (route) return route;
  }
  return null;
}

/** Đường đi từ module (cấp 1) tới mục khớp route hiện tại nhất — dùng cho breadcrumb. Rỗng nếu không khớp mục nào. */
export function findActiveTrail(items: AdminMenuTreeNode[], pathname: string): AdminMenuTreeNode[] {
  let best: AdminMenuTreeNode[] = [];
  let bestLength = -1;

  function walk(nodes: AdminMenuTreeNode[], trail: AdminMenuTreeNode[]) {
    for (const node of nodes) {
      const nextTrail = [...trail, node];
      if (isRouteActive(node.route, pathname) && (node.route?.length ?? 0) > bestLength) {
        best = nextTrail;
        bestLength = node.route?.length ?? 0;
      }
      walk(node.children, nextTrail);
    }
  }

  walk(items, []);
  return best;
}

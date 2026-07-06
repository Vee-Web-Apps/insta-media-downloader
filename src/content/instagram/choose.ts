import type { Node } from "./types";

export interface Chosen {
  chosen: Node[];
  who?: string;
}

export function chooseNode(nodes: Node[], href: string): Chosen {
  let urlCode: string | undefined;
  try {
    urlCode = new URL(href).pathname.match(/\/(?:p|reel|tv)\/([^/]+)/)?.[1];
  } catch {
    urlCode = undefined;
  }

  const matched = urlCode ? nodes.find((n) => n.code === urlCode) : undefined;
  const chosen = matched ? [matched] : nodes.filter((n) => n.explore == null);
  const who = matched?.user?.username ?? chosen[0]?.user?.username;

  return { chosen, who };
}

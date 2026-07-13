import { type Node, VIDEO, CAROUSEL } from "./types";

export interface Chosen {
  chosen: Node[];
  who?: string;
}

function isFullNode(n: Node): boolean {
  if (n.media_type === VIDEO) return !!n.video_versions?.length;
  if (n.media_type === CAROUSEL) return !!n.carousel_media?.length;
  return !!n.image_versions2?.candidates?.length;
}

export function chooseNode(nodes: Node[], href: string): Chosen {
  let urlCode: string | undefined;
  try {
    urlCode = new URL(href).pathname.match(/\/(?:p|reel|tv)\/([^/]+)/)?.[1];
  } catch {
    urlCode = undefined;
  }

  let matched: Node | undefined;
  if (urlCode) {
    const sameCode = nodes.filter((n) => n.code === urlCode);
    matched = sameCode.find(isFullNode) ?? sameCode[0];
  }

  const chosen = matched ? [matched] : nodes.filter((n) => n.explore == null);
  const who = matched?.user?.username ?? chosen[0]?.user?.username;

  return { chosen, who };
}

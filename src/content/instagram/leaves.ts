import { type Node, type Leaf, CAROUSEL } from "./types";

export function extractLeaves(chosen: Node[], who?: string): Leaf[] {
  const leaves: Leaf[] = [];

  for (const node of chosen) {
    const attribution = node.user?.username ?? who;
    const code = node.code;
    if (node.media_type === CAROUSEL && Array.isArray(node.carousel_media)) {
      node.carousel_media.forEach((child, index) => {
        leaves.push({
          node: child,
          who: child.user?.username ?? attribution,
          index,
          code: child.code ?? code,
          carouselIndex: index,
        });
      });
    } else {
      leaves.push({ node, who: attribution, index: 0, code });
    }
  }

  return leaves;
}

export type MaterialName = "fold" | "compression" | "articulation" | "sponge" | "rope" | "ribbon" | "bellows" | "spring" | "flower" | "foil" | "wheel" | "bear" | "ethernet";

// Each illustration has an authored mechanism, not a generic squash effect.
export const materialSpecimens: { id: string; name: MaterialName }[] = [
  { id: "cloth", name: "fold" },
  { id: "ribbon", name: "ribbon" },
  { id: "spring", name: "spring" },
  { id: "hinge", name: "articulation" },
  { id: "ethernet", name: "ethernet" },
  { id: "wheel", name: "wheel" },
  { id: "cord", name: "rope" },
  { id: "lattice", name: "compression" },
  { id: "foil", name: "foil" },
  { id: "bellows", name: "bellows" },
  { id: "flower", name: "flower" },
  { id: "sponge", name: "sponge" },
  { id: "bear", name: "bear" },
];

export function materialImage(name: MaterialName) {
  const version = ["fold", "compression", "articulation", "sponge"].includes(name) ? "v3" : "v4";
  return `/media/dirac-material-${name}-light-${version}.webp`;
}

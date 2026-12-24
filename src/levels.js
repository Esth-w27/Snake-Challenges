const block = (x, y, width = 1, height = 1) =>
  Array.from({ length: width * height }, (_, index) => ({
    x: x + (index % width),
    y: y + Math.floor(index / width),
  }));

export const LEVELS = [
  {
    name: "Première récolte",
    goal: 4,
    speed: 145,
    tip: "Quelques blocs se sont glissés dans l'arène. Garde tes distances !",
    obstacles: [...block(3, 4, 2, 2), ...block(20, 14, 2, 2)],
  },
  {
    name: "Couloir étroit",
    goal: 5,
    speed: 125,
    tip: "Deux murs barrent la route. Cherche les ouvertures pour passer.",
    obstacles: [
      ...block(8, 3, 1, 6), ...block(8, 12, 1, 5),
      ...block(16, 2, 1, 5), ...block(16, 11, 1, 6),
    ],
  },
  {
    name: "Le grand détour",
    goal: 6,
    speed: 108,
    tip: "L'arène est bien encombrée et le serpent accélère. Anticipe tes virages !",
    obstacles: [
      ...block(4, 4, 5, 1), ...block(4, 15, 5, 1),
      ...block(16, 4, 5, 1), ...block(16, 15, 5, 1),
      ...block(11, 8, 3, 1), ...block(11, 11, 3, 1),
    ],
  },
];

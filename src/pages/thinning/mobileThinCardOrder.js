// ** opt. 2024-12-21 **

export function moveCardById(items, id, delta) {
  const index = items.findIndex((c) => String(c.id) === String(id));
  const target = index + delta;
  if (index < 0 || target < 0 || target >= items.length || ![-1, 1].includes(delta)) return items;
  const next = [...items];
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}
export function moveSelectedToTop(items) {
  return [...items.filter((c) => c.selected === true), ...items.filter((c) => c.selected !== true)];
}

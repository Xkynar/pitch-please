/** Short random id for locally created records. Not cryptographic; collisions are irrelevant at this scale. */
export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

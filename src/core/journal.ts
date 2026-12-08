export type JournalEntry = { id: string; date: string; idiom: string; sentence: string; updatedAt: string };

/** R-26: soft check only — saving is still allowed. */
export function containsIdiom(sentence: string, idiom: string): boolean {
  return sentence.includes(idiom);
}

/** Adds or replaces the entry with the same id; returns newest first (R-27). */
export function upsertEntry(entries: readonly JournalEntry[], entry: JournalEntry): JournalEntry[] {
  return sortEntries([...entries.filter((e) => e.id !== entry.id), entry]);
}

export function deleteEntry(entries: readonly JournalEntry[], id: string): JournalEntry[] {
  return entries.filter((e) => e.id !== id);
}

export function sortEntries(entries: readonly JournalEntry[]): JournalEntry[] {
  return [...entries].sort((a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt));
}

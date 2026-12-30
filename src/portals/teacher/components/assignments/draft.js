export const draftKey = (classId) => `learnivora-assignment-draft-${classId}`
export function readDraft(classId) {
  try { return JSON.parse(localStorage.getItem(draftKey(classId))) } catch { return null }
}

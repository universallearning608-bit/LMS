/* One account per student, however many classes they are enrolled in. The accounts are derived from the
   class rosters (the student ID is the key), which is how a server would join them. */
export const accountKey = (s) => s.register.trim().toLowerCase()

export function directory(classes) {
  const accounts = new Map()
  for (const cls of classes) for (const s of cls.students) {
    const account = accounts.get(accountKey(s)) ?? { id: s.id, name: s.name, register: s.register, regId: s.regId, email: s.email, department: s.department, programme: s.programme, semester: s.semester, phone: s.phone, classes: [] }
    account.classes.push({ cls, record: s })
    accounts.set(accountKey(s), account)
  }
  return accounts
}

/* why this row cannot use an existing account, or '' */
export function accountClash(row, accounts) {
  const same = accounts.get(accountKey(row))
  if (same && same.name.trim().toLowerCase() !== row.name.trim().toLowerCase()) return `This ID belongs to ${same.name}`
  const email = row.email.trim().toLowerCase()
  const other = [...accounts.values()].find((a) => a.email.toLowerCase() === email && accountKey(a) !== accountKey(row))
  return other ? `Email is used by ${other.name}` : ''
}

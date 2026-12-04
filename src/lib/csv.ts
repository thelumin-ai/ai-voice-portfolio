/**
 * Escapes a value for safe CSV export, neutralizing Excel / Google Sheets
 * formula injection (=, +, -, @, tab, CR prefixes) and properly quoting cells.
 */
export function escapeCsvCell(value: string | null | undefined): string {
  const normalized = (value ?? '').replace(/\r?\n/g, ' ')
  const formulaSafe = /^[=+\-@\t\r]/.test(normalized) ? `'${normalized}` : normalized
  if (/[",]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`
  }
  return formulaSafe
}

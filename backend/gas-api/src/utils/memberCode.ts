/**
 * Member Code Formatting (Approved BRD v1.0 / ADR-005)
 * Format: MYYMM-0000 (CE Year, Month, continuous yearly sequence reset Jan 1)
 * Example: formatMemberCode(2022, 4, 14) => "M2204-0014"
 *
 * Rules:
 * - Used for all Members including Kids.
 * - Returning "Bye" members reuse their existing M_ID.
 * - Production sequence allocation MUST run inside GAS LockService.getScriptLock()
 *   against `06_Sys_Sequences` (`MEM_YYYY`) to guarantee zero duplicate numbers.
 */
export function formatMemberCode(yearCE: number, month: number, yearlySequence: number): string {
  const yy = String(yearCE).slice(-2).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  const seq = String(yearlySequence).padStart(4, '0');
  return `M${yy}${mm}-${seq}`;
}

export function getSequenceKey(yearCE: number): string {
  return `MEM_${yearCE}`;
}

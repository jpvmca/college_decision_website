/**
 * When a college's recorded programme fee is officially stated to include hostel,
 * the generic "hostel and mess are not included" footnote must not be shown.
 * Default is false, so every other college keeps the existing footnote.
 *
 * Add an institute id here only after checking the official fee notice.
 * SDMIMD (1561): https://www.sdmimd.ac.in/PGDM/ and https://pgdmadmissions.sdmimd.ac.in/
 * say the 2027-29 PGDM fee of Rs 14,60,000 includes tuition and hostel; mess is extra.
 */
export const FEE_INCLUDES_HOSTEL_INSTITUTE_IDS = new Set<number>([1561]);

export function feeIncludesHostel(instituteId: number | null | undefined): boolean {
  return FEE_INCLUDES_HOSTEL_INSTITUTE_IDS.has(Number(instituteId));
}

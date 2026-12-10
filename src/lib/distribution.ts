/**
 * Deterministic, least-loaded lead distribution planner.
 *
 * Given the ordered list of eligible staff, their current open-lead counts, and
 * the leads to assign, it returns a per-staff bucket of lead ids. Each lead goes
 * to the staff member with the fewest assigned leads (ties broken by the order
 * of `staffIds`), which keeps the workload balanced and makes the behaviour easy
 * to unit test.
 */
export function planDistribution(
  staffIds: string[],
  existingCounts: Record<string, number | undefined>,
  leadIds: string[],
): Record<string, string[]> {
  const plan: Record<string, string[]> = {};
  if (staffIds.length === 0) return plan;

  const counts: Record<string, number> = {};
  for (const id of staffIds) {
    plan[id] = [];
    counts[id] = existingCounts[id] ?? 0;
  }

  for (const leadId of leadIds) {
    let target = staffIds[0];
    for (const id of staffIds) {
      if (counts[id] < counts[target]) target = id;
    }
    plan[target].push(leadId);
    counts[target] += 1;
  }

  return plan;
}

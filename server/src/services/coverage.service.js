export const isCheckSatisfied = (check) => {

  if (!check || check.completed !== true) {
    return false;
  }

  if (!check.completedBy || !check.completedAt) {
    return false;
  }

  const completedAt = new Date(check.completedAt);

  if (Number.isNaN(completedAt.getTime())) {
    return false;
  }

  if (check.evidenceRequired) {

    if (
      typeof check.evidence !== "string" ||
      check.evidence.trim().length === 0
    ) {
      return false;
    }
  }

  return true;
};

export const calculateCoverage = (checklist = []) => {

  if (!Array.isArray(checklist)) {
    throw new Error("Invalid verification checklist");
  }

  let totalWeight = 0;
  let completedWeight = 0;

  let completedChecks = 0;
  let requiredChecks = 0;
  let completedRequiredChecks = 0;

  const missingRequiredChecks = [];
  const missingEvidence = [];
  const seenIds = new Set();

  for (const check of checklist) {

    if (
      !check ||
      typeof check.checkId !== "string" ||
      !check.checkId.trim() ||
      seenIds.has(check.checkId)
    ) {
      throw new Error("Invalid or duplicate check ID");
    }

    seenIds.add(check.checkId);

    if (
      !Number.isFinite(check.weight) ||
      check.weight <= 0 ||
      check.weight > 100
    ) {
      throw new Error("Invalid verification weight");
    }

    totalWeight += check.weight;

    const satisfied = isCheckSatisfied(check);

    if (satisfied) {
      completedWeight += check.weight;
      completedChecks++;
    }

    if (check.required) {

      requiredChecks++;

      if (satisfied) {
        completedRequiredChecks++;
      } else {
        missingRequiredChecks.push(check.checkId);
      }
    }

    if (
      check.completed &&
      check.evidenceRequired &&
      (
        typeof check.evidence !== "string" ||
        !check.evidence.trim()
      )
    ) {
      missingEvidence.push(check.checkId);
    }
  }

  const coverage = totalWeight === 0
    ? 0
    : Number(
        (
          completedWeight / totalWeight * 100
        ).toFixed(2)
      );

  return {
    coverage,

    totalWeight,
    completedWeight,

    totalChecks: checklist.length,
    completedChecks,

    requiredChecks,
    completedRequiredChecks,

    allRequiredCompleted:
      requiredChecks > 0 &&
      requiredChecks === completedRequiredChecks,

    missingRequiredChecks,
    missingEvidence
  };
};
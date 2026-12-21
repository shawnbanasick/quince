import { calculatePresortCounts } from "../../utilities/calculatePresortCounts.js";

// This helper may be used during presort, so retain partial counts by default.
// Use { requireComplete: true } when preparing final results.
export default function mobileCalcPresortCountsObject(sortResults, { requireComplete = false } = {}) {
  return calculatePresortCounts(sortResults, (item) => {
    const flags = [
      ["neu", item.yellowChecked], ["pos", item.greenChecked], ["neg", item.pinkChecked],
    ];
    const active = flags.filter(([, checked]) => checked === true);
    if (active.length > 1) throw new Error("Conflicting presort classification flags.");
    return active[0]?.[0];
  }, "|", { allowUnclassified: !requireComplete });
}

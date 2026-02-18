export const kstDayRangeUtc = (base = new Date()) => {
  const kstOffsetMs = 9 * 60 * 60 * 1000;
  const kstNow = new Date(base.getTime() + kstOffsetMs);
  const startUtc =
    Date.UTC(
      kstNow.getUTCFullYear(),
      kstNow.getUTCMonth(),
      kstNow.getUTCDate(),
      0,
      0,
      0,
    ) - kstOffsetMs;
  return {
    startIso: new Date(startUtc).toISOString(),
    endIso: new Date(startUtc + 24 * 60 * 60 * 1000).toISOString(),
  };
};

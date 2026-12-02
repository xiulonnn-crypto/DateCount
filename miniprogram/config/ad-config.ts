export const adConfig = {
  adsEnabled: false,
  resultAdUnitId: "",
  countdownAdUnitId: "",
  debugMode: false,
} as const;

export const showResultAd = adConfig.adsEnabled && /^adunit-[a-zA-Z0-9]+$/.test(adConfig.resultAdUnitId);
export const showCountdownAd = adConfig.adsEnabled && /^adunit-[a-zA-Z0-9]+$/.test(adConfig.countdownAdUnitId);

import { adConfig } from "../../config/ad-config";
import { trackEvent } from "../../services/analytics";

Component({
  data: { visible: adConfig.adsEnabled && /^adunit-[a-zA-Z0-9]+$/.test(adConfig.resultAdUnitId), unitId: adConfig.resultAdUnitId },
  methods: {
    onLoad() { trackEvent("ad_load_success"); if (adConfig.debugMode) console.info("[DateCount ad] loaded"); },
    onError(event: any) {
      this.setData({ visible: false });
      trackEvent("ad_load_failed");
      if (adConfig.debugMode) console.warn("[DateCount ad] failed", event.detail?.errCode);
    },
  },
});

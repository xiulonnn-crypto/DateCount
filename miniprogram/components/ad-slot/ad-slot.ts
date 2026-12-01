import { adConfig, showResultAd } from "../../config/ad-config";
import { trackEvent } from "../../services/analytics";

Component({
  data: { visible: showResultAd, unitId: adConfig.resultAdUnitId },
  methods: {
    onLoad() { trackEvent("ad_load_success"); },
    onError() {
      this.setData({ visible: false });
      trackEvent("ad_load_failed");
    },
  },
});

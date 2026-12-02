import { adConfig, showResultAd } from "../../config/ad-config";

Component({
  properties: { slotId: { type: String, value: adConfig.resultAdUnitId } },
  data: { visible: showResultAd || (adConfig.adsEnabled && /^adunit-[a-zA-Z0-9]+$/.test(adConfig.countdownAdUnitId)) },
  methods: {
    onError() {
      this.setData({ visible: false });
    },
  },
});

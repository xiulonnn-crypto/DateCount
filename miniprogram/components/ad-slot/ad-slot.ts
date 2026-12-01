import { adConfig, showResultAd } from "../../config/ad-config";

Component({
  data: { visible: showResultAd, unitId: adConfig.resultAdUnitId },
  methods: {
    onError() {
      this.setData({ visible: false });
    },
  },
});

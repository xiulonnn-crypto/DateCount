Component({
  properties: {
    event: { type: Object, value: {} },
    variant: { type: String, value: "row" },
    size: { type: String, value: "home" },
    interactive: { type: Boolean, value: false },
  },
  methods: {
    onTap() {
      const event = this.data.event as { id?: string } | undefined;
      if (!this.data.interactive || !event?.id) return;
      this.triggerEvent("select", { id: event.id });
    },
  },
});

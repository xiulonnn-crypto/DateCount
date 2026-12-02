import type { EventDraft } from "../core/countdown";
let pending: EventDraft | undefined;
export function setPendingDraft(draft: EventDraft): void { pending = draft; }
export function takePendingDraft(): EventDraft | undefined { const value = pending; pending = undefined; return value; }

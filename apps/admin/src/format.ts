import { APP_TIME_ZONE } from "@pa/shared";

export const fmtDateTime = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString("pt-PT", {
        timeZone: APP_TIME_ZONE,
        dateStyle: "short",
        timeStyle: "short",
      })
    : "—";

import { describe, expect, it, vi } from "vitest";
import { createFailureAlerter } from "./email";

describe("createFailureAlerter", () => {
  it("envia no máximo um email por chave dentro da janela", async () => {
    const send = vi.fn(async () => {});
    const alert = createFailureAlerter({ send }, 60_000);
    await alert("user-1", "a", "a");
    await alert("user-1", "b", "b");
    await alert("user-2", "c", "c");
    expect(send).toHaveBeenCalledTimes(2);
  });
});

import { describe, expect, it, vi } from "vitest";
import { createFrameGate } from "@/lib/frame-gate";

describe("createFrameGate", () => {
  it("começa rodando e não avisa nada sem mudança", () => {
    const onChange = vi.fn();
    const gate = createFrameGate(onChange);
    expect(gate.running).toBe(true);
    gate.set("offscreen", false, 10);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("para ao ocultar a aba e volta com o tempo parado", () => {
    const onChange = vi.fn();
    const gate = createFrameGate(onChange);
    gate.set("hidden", true, 1000);
    expect(gate.running).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith(false, 0);
    gate.set("hidden", false, 4500);
    expect(gate.running).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith(true, 3500);
  });

  it("só volta quando todos os motivos saem", () => {
    const onChange = vi.fn();
    const gate = createFrameGate(onChange);
    gate.set("hidden", true, 0);
    gate.set("offscreen", true, 100);
    gate.set("hidden", false, 200);
    expect(gate.running).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);
    gate.set("offscreen", false, 700);
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(onChange).toHaveBeenLastCalledWith(true, 700);
  });

  it("repetir o mesmo motivo não avisa de novo", () => {
    const onChange = vi.fn();
    const gate = createFrameGate(onChange);
    gate.set("offscreen", true, 0);
    gate.set("offscreen", true, 50);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

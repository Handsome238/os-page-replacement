import { describe, expect, it } from 'vitest';
import { runLRU } from '../src/core/algorithms/lru';
import { simulate } from '../src/core/simulate';

function checkInvariants(result: ReturnType<typeof runLRU>): void {
  const { frameCount } = result.input;
  let previousFaults = 0;
  for (const step of result.steps) {
    expect(step.frames).toHaveLength(frameCount);
    expect(step.frames[step.frameIndex]).toBe(step.page);
    const resident = step.frames.filter((frame): frame is number => frame !== null);
    expect(new Set(resident).size).toBe(resident.length);
    if (step.policyState.kind !== 'LRU') throw new Error('状态应为 LRU');
    const { recency } = step.policyState;
    expect(recency).toHaveLength(resident.length);
    expect([...recency].sort((a, b) => a - b)).toEqual([...resident].sort((a, b) => a - b));
    if (step.hit) {
      expect(step.evicted).toBeNull();
      expect(step.faultCount).toBe(previousFaults);
    } else {
      expect(step.faultCount).toBe(previousFaults + 1);
      if (step.evicted !== null) expect(step.frames).not.toContain(step.evicted);
    }
    previousFaults = step.faultCount;
  }
  expect(previousFaults).toBe(result.summary.faults);
  expect(result.summary.hits + result.summary.faults).toBe(result.summary.accesses);
}

describe('LRU 页面置换', () => {
  it('通过公共入口逐步复现 E05 的手算结果', () => {
    const result = simulate({ algorithm: 'LRU', sequence: [1, 2, 3, 1, 4, 2], frameCount: 3 });
    if (!result.ok) throw new Error('E05 输入应通过校验');
    const { initial, steps, summary } = result.data;
    expect(initial).toEqual({ frames: [null, null, null], policyState: { kind: 'LRU', recency: [] } });
    expect(steps.map(({ frames }) => frames)).toEqual([
      [1, null, null], [1, 2, null], [1, 2, 3], [1, 2, 3], [1, 4, 3], [1, 4, 2],
    ]);
    expect(steps.map(({ policyState }) => policyState)).toEqual([
      { kind: 'LRU', recency: [1] },
      { kind: 'LRU', recency: [1, 2] },
      { kind: 'LRU', recency: [1, 2, 3] },
      { kind: 'LRU', recency: [2, 3, 1] },
      { kind: 'LRU', recency: [3, 1, 4] },
      { kind: 'LRU', recency: [1, 4, 2] },
    ]);
    expect(steps.map(({ step, hit, evicted, frameIndex, faultCount }) => (
      [step, hit, evicted, frameIndex, faultCount]
    ))).toEqual([
      [1, false, null, 0, 1], [2, false, null, 1, 2], [3, false, null, 2, 3],
      [4, true, null, 0, 3], [5, false, 2, 1, 4], [6, false, 3, 2, 5],
    ]);
    expect(steps.every(({ explanation, scans }) => explanation.trim().length > 0 && scans.length === 0)).toBe(true);
    expect(steps[4]?.explanation).toContain('页 2 最久未访问');
    expect(summary).toEqual({ accesses: 6, hits: 1, faults: 5, faultRate: 5 / 6 });
    checkInvariants(result.data);
  });

  it('同一序列用 4 页框比 3 页框少缺页两次（E04）', () => {
    const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    expect(runLRU({ sequence, frameCount: 3 }).summary.faults).toBe(10);
    expect(runLRU({ sequence, frameCount: 4 }).summary.faults).toBe(8);
  });

  it.each([
    { sequence: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], frameCount: 3, faults: 12 },
    { sequence: [1, 2, 1, 2, 3, 1, 2, 1, 2, 4, 1, 2], frameCount: 3, faults: 4 },
    { sequence: [1, 2, 1, 2, 3, 4, 5, 6, 1, 2, 1, 2], frameCount: 3, faults: 8 },
    { sequence: [0, 0, 0], frameCount: 2, faults: 1 },
    { sequence: [Number.MAX_SAFE_INTEGER], frameCount: 5, faults: 1 },
    { sequence: Array.from({ length: 30 }, (_, index) => index), frameCount: 5, faults: 30 },
  ])('序列 $sequence 在 $frameCount 页框下缺页 $faults 次', ({ sequence, frameCount, faults }) => {
    const result = runLRU({ sequence, frameCount });
    expect(result.summary.faults).toBe(faults);
    expect(result.steps).toHaveLength(sequence.length);
    checkInvariants(result);
  });

  it('命中只更新最近访问顺序，页框保持不变', () => {
    const result = runLRU({ sequence: [1, 2, 1], frameCount: 2 });
    expect(result.steps[2]).toMatchObject({
      hit: true, evicted: null, frameIndex: 0, faultCount: 2,
      frames: [1, 2], policyState: { kind: 'LRU', recency: [2, 1] },
    });
  });

  it('页号 0 可以被淘汰，各次运行和各步快照独立', () => {
    const input = { sequence: [0, 0, 1, 2], frameCount: 2 };
    const result = runLRU(input);
    expect(result).toEqual(runLRU(input));
    const first = result.steps[0]!;
    first.frames[0] = 99;
    if (first.policyState.kind !== 'LRU') throw new Error('状态应为 LRU');
    first.policyState.recency[0] = 99;
    first.scans.push({ frameIndex: 0, pageBefore: null, bitBefore: 0, action: 'LOAD' });
    expect(result.steps[1]).toMatchObject({ frames: [0, null], policyState: { recency: [0] }, scans: [] });
    expect(result.initial.frames).toEqual([null, null]);
    result.input.sequence[0] = 99;
    expect(input.sequence).toEqual([0, 0, 1, 2]);
  });

  it('栈性质：3 页框驻留的页始终包含在 4 页框中', () => {
    const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    const small = runLRU({ sequence, frameCount: 3 }).steps;
    const large = runLRU({ sequence, frameCount: 4 }).steps;
    small.forEach((step, index) => {
      const largeFrames = large[index]!.frames;
      for (const page of step.frames) if (page !== null) expect(largeFrames).toContain(page);
    });
  });
});

import { describe, expect, it } from 'vitest';
import { runFIFO } from '../src/core/algorithms/fifo';
import { compareAlgorithms, simulate } from '../src/core/simulate';

describe('FIFO 页面置换', () => {
  it('通过公共入口逐步复现 E05 的手算结果', () => {
    const result = simulate({ algorithm: 'FIFO', sequence: [1, 2, 3, 1, 4, 2], frameCount: 3 });
    if (!result.ok) throw new Error('E05 输入应通过校验');
    const { initial, steps, summary } = result.data;
    expect(initial).toEqual({ frames: [null, null, null], policyState: { kind: 'FIFO', queue: [] } });
    expect(steps.map(({ frames }) => frames)).toEqual([
      [1, null, null], [1, 2, null], [1, 2, 3], [1, 2, 3], [4, 2, 3], [4, 2, 3],
    ]);
    expect(steps.map(({ policyState }) => policyState)).toEqual(
      [[1], [1, 2], [1, 2, 3], [1, 2, 3], [2, 3, 4], [2, 3, 4]]
        .map((queue) => ({ kind: 'FIFO', queue })),
    );
    expect(steps.map(({ step, hit, evicted, frameIndex, faultCount }) => (
      [step, hit, evicted, frameIndex, faultCount]
    ))).toEqual([
      [1, false, null, 0, 1], [2, false, null, 1, 2], [3, false, null, 2, 3],
      [4, true, null, 0, 3], [5, false, 1, 0, 4], [6, true, null, 1, 4],
    ]);
    expect(steps.every(({ explanation, scans }) => explanation.trim() && scans.length === 0)).toBe(true);
    expect(steps[4]?.explanation).toContain('页 1 最早装入');
    expect(summary).toEqual({ accesses: 6, hits: 2, faults: 4, faultRate: 4 / 6 });
  });

  it('同一序列用 4 页框比 3 页框多缺页一次（E04）', () => {
    const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    expect(runFIFO({ sequence, frameCount: 3 }).summary.faults).toBe(9);
    expect(runFIFO({ sequence, frameCount: 4 }).summary.faults).toBe(10);
  });

  it.each([
    { sequence: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], frameCount: 3, faults: 12 },
    { sequence: [1, 2, 1, 2, 3, 1, 2, 1, 2, 4, 1, 2], frameCount: 3, faults: 6 },
    { sequence: [1, 2, 1, 2, 3, 4, 5, 6, 1, 2, 1, 2], frameCount: 3, faults: 8 },
    { sequence: [0, 0, 0], frameCount: 2, faults: 1 },
    { sequence: [Number.MAX_SAFE_INTEGER], frameCount: 5, faults: 1 },
    { sequence: Array.from({ length: 30 }, (_, index) => index), frameCount: 5, faults: 30 },
  ])('序列 $sequence 在 $frameCount 页框下缺页 $faults 次', ({ sequence, frameCount, faults }) => {
    const result = runFIFO({ sequence, frameCount });
    expect(result.summary.faults).toBe(faults);
    expect(result.steps).toHaveLength(sequence.length);
    expect(result.steps.every((step) => step.frames.length === frameCount)).toBe(true);
  });

  it('页号 0 可以被淘汰，各次运行和各步快照独立', () => {
    const input = { sequence: [0, 0, 1, 2], frameCount: 2 };
    const result = runFIFO(input);
    expect(result).toEqual(runFIFO(input));
    expect(result.steps[3]?.evicted).toBe(0);
    const first = result.steps[0]!;
    first.frames[0] = 99;
    if (first.policyState.kind !== 'FIFO') throw new Error('状态应为 FIFO');
    first.policyState.queue[0] = 99;
    first.scans.push({ frameIndex: 0, pageBefore: null, bitBefore: 0, action: 'LOAD' });
    expect(result.steps[1]).toMatchObject({ frames: [0, null], policyState: { queue: [0] }, scans: [] });
    expect(result.initial.frames).toEqual([null, null]);
    result.input.sequence[0] = 99;
    expect(input.sequence).toEqual([0, 0, 1, 2]);
  });

  it('单算法入口和比较入口均拒绝非法共同输入', () => {
    const input = { sequence: [1, -2], frameCount: 3 };
    const single = simulate({ ...input, algorithm: 'FIFO' });
    const comparison = compareAlgorithms(input);
    expect(single).toEqual(comparison);
    expect(single).toMatchObject({ ok: false, errors: [{ code: 'INVALID_PAGE', index: 1 }] });
  });
});

import { describe, expect, it } from 'vitest';
import { runClock } from '../src/core/algorithms/clock';
import { compareAlgorithms, simulate } from '../src/core/simulate';

function checkInvariants(result: ReturnType<typeof runClock>): void {
  const { frameCount } = result.input;
  let previousFaults = 0;
  for (const step of result.steps) {
    expect(step.frames).toHaveLength(frameCount);
    expect(step.frames[step.frameIndex]).toBe(step.page);
    const resident = step.frames.filter((frame): frame is number => frame !== null);
    expect(new Set(resident).size).toBe(resident.length);
    expect(step.policyState.kind).toBe('CLOCK');
    if (step.policyState.kind !== 'CLOCK') throw new Error('状态应为 CLOCK');
    const { bits, hand } = step.policyState;
    expect(bits).toHaveLength(frameCount);
    expect(bits.every((bit) => bit === 0 || bit === 1)).toBe(true);
    expect(hand).toBeGreaterThanOrEqual(0);
    expect(hand).toBeLessThan(frameCount);

    if (step.hit) {
      expect(step.evicted).toBeNull();
      expect(step.faultCount).toBe(previousFaults);
      expect(step.scans).toEqual([]);
    } else {
      expect(step.faultCount).toBe(previousFaults + 1);
      expect(step.scans.length).toBeGreaterThan(0);
      const finalScan = step.scans.at(-1)!;
      expect(['LOAD', 'REPLACE']).toContain(finalScan.action);
      expect(finalScan.frameIndex).toBe(step.frameIndex);
      if (finalScan.action === 'LOAD') {
        expect(finalScan.pageBefore).toBeNull();
        expect(step.evicted).toBeNull();
      } else {
        expect(finalScan.pageBefore).toBe(step.evicted);
        expect(step.evicted).not.toBeNull();
        expect(step.frames).not.toContain(step.evicted);
      }
      for (const scan of step.scans) {
        expect(scan.frameIndex).toBeGreaterThanOrEqual(0);
        expect(scan.frameIndex).toBeLessThan(frameCount);
        if (scan.action === 'CLEAR_AND_ADVANCE') {
          expect(scan.pageBefore).not.toBeNull();
          expect(scan.bitBefore).toBe(1);
        }
      }
    }
    previousFaults = step.faultCount;
  }
  expect(previousFaults).toBe(result.summary.faults);
  expect(result.summary.hits + result.summary.faults).toBe(result.summary.accesses);
}

describe('Clock 页面置换', () => {
  it('通过公共入口逐步复现 E05 的手算结果和扫描过程', () => {
    const result = simulate({ algorithm: 'CLOCK', sequence: [1, 2, 3, 1, 4, 2], frameCount: 3 });
    if (!result.ok) throw new Error('E05 输入应通过校验');
    const { initial, steps, summary } = result.data;

    expect(initial).toEqual({
      frames: [null, null, null],
      policyState: { kind: 'CLOCK', bits: [0, 0, 0], hand: 0 },
    });
    expect(steps.map(({ frames }) => frames)).toEqual([
      [1, null, null], [1, 2, null], [1, 2, 3], [1, 2, 3], [4, 2, 3], [4, 2, 3],
    ]);
    expect(steps.map(({ policyState }) => policyState)).toEqual([
      { kind: 'CLOCK', bits: [1, 0, 0], hand: 1 },
      { kind: 'CLOCK', bits: [1, 1, 0], hand: 2 },
      { kind: 'CLOCK', bits: [1, 1, 1], hand: 0 },
      { kind: 'CLOCK', bits: [1, 1, 1], hand: 0 },
      { kind: 'CLOCK', bits: [1, 0, 0], hand: 1 },
      { kind: 'CLOCK', bits: [1, 1, 0], hand: 1 },
    ]);
    expect(steps.map(({ step, hit, evicted, frameIndex, faultCount }) => (
      [step, hit, evicted, frameIndex, faultCount]
    ))).toEqual([
      [1, false, null, 0, 1], [2, false, null, 1, 2], [3, false, null, 2, 3],
      [4, true, null, 0, 3], [5, false, 1, 0, 4], [6, true, null, 1, 4],
    ]);
    expect(steps.map(({ scans }) => scans)).toEqual([
      [{ frameIndex: 0, pageBefore: null, bitBefore: 0, action: 'LOAD' }],
      [{ frameIndex: 1, pageBefore: null, bitBefore: 0, action: 'LOAD' }],
      [{ frameIndex: 2, pageBefore: null, bitBefore: 0, action: 'LOAD' }],
      [],
      [
        { frameIndex: 0, pageBefore: 1, bitBefore: 1, action: 'CLEAR_AND_ADVANCE' },
        { frameIndex: 1, pageBefore: 2, bitBefore: 1, action: 'CLEAR_AND_ADVANCE' },
        { frameIndex: 2, pageBefore: 3, bitBefore: 1, action: 'CLEAR_AND_ADVANCE' },
        { frameIndex: 0, pageBefore: 1, bitBefore: 0, action: 'REPLACE' },
      ],
      [],
    ]);
    expect(steps[4]?.explanation).toContain('清零下标 0、1、2 的引用位');
    expect(steps[4]?.explanation).toContain('在下标 0 淘汰页 1');
    expect(steps.every(({ explanation }) => explanation.trim().length > 0)).toBe(true);
    expect(summary).toEqual({ accesses: 6, hits: 2, faults: 4, faultRate: 4 / 6 });
    checkInvariants(result.data);
  });

  it('同一序列用 3 页框和 4 页框均缺页 10 次以内的预期值（E04）', () => {
    const sequence = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    expect(runClock({ sequence, frameCount: 3 }).summary.faults).toBe(9);
    expect(runClock({ sequence, frameCount: 4 }).summary.faults).toBe(10);
  });

  it.each([
    { sequence: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4], frameCount: 3, faults: 12 },
    { sequence: [1, 2, 1, 2, 3, 1, 2, 1, 2, 4, 1, 2], frameCount: 3, faults: 6 },
    { sequence: [1, 2, 1, 2, 3, 4, 5, 6, 1, 2, 1, 2], frameCount: 3, faults: 8 },
    { sequence: [1, 2, 3, 1, 4, 2], frameCount: 3, faults: 4 },
    { sequence: [0, 0, 0], frameCount: 2, faults: 1 },
    { sequence: [Number.MAX_SAFE_INTEGER], frameCount: 5, faults: 1 },
    { sequence: Array.from({ length: 30 }, (_, index) => index), frameCount: 5, faults: 30 },
  ])('序列 $sequence 在 $frameCount 页框下缺页 $faults 次', ({ sequence, frameCount, faults }) => {
    const result = runClock({ sequence, frameCount });
    expect(result.summary.faults).toBe(faults);
    expect(result.steps).toHaveLength(sequence.length);
    checkInvariants(result);
  });

  it('命中只设置引用位，不移动指针也不产生扫描记录', () => {
    const result = runClock({ sequence: [1, 2, 3, 1], frameCount: 3 });
    expect(result.steps[3]).toMatchObject({
      hit: true,
      evicted: null,
      frameIndex: 0,
      faultCount: 3,
      frames: [1, 2, 3],
      policyState: { kind: 'CLOCK', bits: [1, 1, 1], hand: 0 },
      scans: [],
    });
  });

  it('页号 0 可以被淘汰，各次运行和各步快照独立', () => {
    const input = { sequence: [0, 0, 1, 2], frameCount: 2 };
    const result = runClock(input);
    expect(result).toEqual(runClock(input));
    expect(result.steps[3]?.evicted).toBe(0);

    const first = result.steps[0]!;
    first.frames[0] = 99;
    if (first.policyState.kind !== 'CLOCK') throw new Error('状态应为 CLOCK');
    first.policyState.bits[0] = 0;
    first.policyState.hand = 1;
    first.scans[0]!.action = 'REPLACE';
    expect(result.steps[1]).toMatchObject({
      frames: [0, null],
      policyState: { kind: 'CLOCK', bits: [1, 0], hand: 1 },
      scans: [],
    });
    expect(result.initial).toMatchObject({
      frames: [null, null],
      policyState: { kind: 'CLOCK', bits: [0, 0], hand: 0 },
    });
    result.input.sequence[0] = 99;
    expect(input.sequence).toEqual([0, 0, 1, 2]);
  });

  it('比较入口按 FIFO、LRU、CLOCK 固定顺序返回三项结果', () => {
    const result = compareAlgorithms({ sequence: [1, 2, 3, 1, 4, 2], frameCount: 3 });
    if (!result.ok) throw new Error('E05 输入应通过校验');
    expect(result.data.results.map(({ algorithm }) => algorithm)).toEqual(['FIFO', 'LRU', 'CLOCK']);
    expect(result.data.results.map(({ summary }) => summary.faults)).toEqual([4, 5, 4]);
  });

  it('命中保留的引用位会使 Clock 不必与 FIFO 产生相同缺页数', () => {
    const result = compareAlgorithms({ sequence: [1, 2, 3, 4, 2, 1, 2], frameCount: 3 });
    if (!result.ok) throw new Error('反例输入应通过校验');
    expect(result.data.results.map(({ summary }) => summary.faults)).toEqual([6, 5, 5]);
  });
});

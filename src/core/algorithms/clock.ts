import type {
  Bit, ClockScan, ExperimentInput, Frame, SimulationResult, Snapshot, StepResult,
} from '../contracts';

function formatIndexes(indexes: number[]): string {
  return [...new Set(indexes)].join('、');
}

export function runClock(input: ExperimentInput): SimulationResult {
  const sequence = [...input.sequence];
  const { frameCount } = input;
  const frames: Frame[] = Array(frameCount).fill(null);
  const bits: Bit[] = Array(frameCount).fill(0);
  let hand = 0;
  let faultCount = 0;
  const initial: Snapshot = {
    frames: [...frames],
    policyState: { kind: 'CLOCK', bits: [...bits], hand },
  };

  const steps = sequence.map((page, index): StepResult => {
    let frameIndex = frames.indexOf(page);
    const hit = frameIndex !== -1;
    let evicted: number | null = null;
    const scans: ClockScan[] = [];
    let explanation: string;

    if (hit) {
      bits[frameIndex] = 1;
      explanation = `页 ${page} 已在下标 ${frameIndex} 的页框中，本次命中；引用位置为 1，指针保持为 ${hand}。`;
    } else {
      faultCount += 1;
      const startHand = hand;

      while (true) {
        const pageBefore = frames[hand]!;
        const bitBefore = bits[hand]!;
        if (pageBefore === null) {
          scans.push({ frameIndex: hand, pageBefore, bitBefore, action: 'LOAD' });
          frameIndex = hand;
          frames[hand] = page;
          bits[hand] = 1;
          hand = (hand + 1) % frameCount;
          break;
        }
        if (bitBefore === 1) {
          scans.push({ frameIndex: hand, pageBefore, bitBefore, action: 'CLEAR_AND_ADVANCE' });
          bits[hand] = 0;
          hand = (hand + 1) % frameCount;
          continue;
        }

        scans.push({ frameIndex: hand, pageBefore, bitBefore, action: 'REPLACE' });
        frameIndex = hand;
        evicted = pageBefore;
        frames[hand] = page;
        bits[hand] = 1;
        hand = (hand + 1) % frameCount;
        break;
      }

      const clearedIndexes = scans
        .filter((scan) => scan.action === 'CLEAR_AND_ADVANCE')
        .map((scan) => scan.frameIndex);
      const clearText = clearedIndexes.length > 0
        ? `清零下标 ${formatIndexes(clearedIndexes)} 的引用位，`
        : '';
      if (evicted === null) {
        explanation = `页 ${page} 缺页，从指针 ${startHand} 开始扫描；${clearText}在下标 ${frameIndex} 找到空页框并装入，引用位置为 1，指针移至 ${hand}。`;
      } else {
        explanation = `页 ${page} 缺页，从指针 ${startHand} 开始扫描；${clearText}在下标 ${frameIndex} 淘汰页 ${evicted} 并装入页 ${page}，引用位置为 1，指针移至 ${hand}。`;
      }
    }

    return {
      step: index + 1,
      page,
      hit,
      evicted,
      frameIndex,
      faultCount,
      explanation,
      frames: [...frames],
      policyState: { kind: 'CLOCK', bits: [...bits], hand },
      scans: scans.map((scan) => ({ ...scan })),
    };
  });

  const accesses = sequence.length;
  return {
    ruleVersion: '1.0',
    algorithm: 'CLOCK',
    input: { sequence, frameCount },
    initial,
    steps,
    summary: {
      accesses,
      hits: accesses - faultCount,
      faults: faultCount,
      faultRate: faultCount / accesses,
    },
  };
}

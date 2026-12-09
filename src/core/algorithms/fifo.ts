import type { ExperimentInput, Frame, SimulationResult, Snapshot, StepResult } from '../contracts';

export function runFIFO(input: ExperimentInput): SimulationResult {
  const sequence = [...input.sequence];
  const { frameCount } = input;
  const frames: Frame[] = Array(frameCount).fill(null);
  const queue: number[] = [];
  const initial: Snapshot = { frames: [...frames], policyState: { kind: 'FIFO', queue: [] } };
  let faultCount = 0;

  const steps = sequence.map((page, index): StepResult => {
    let frameIndex = frames.indexOf(page);
    const hit = frameIndex !== -1;
    let evicted: number | null = null;
    let explanation: string;

    if (hit) {
      explanation = `页 ${page} 已在下标 ${frameIndex} 的页框中，本次命中，装入顺序保持不变。`;
    } else {
      faultCount += 1;
      frameIndex = frames.indexOf(null);
      if (frameIndex === -1) {
        // 页框已满时，队列中有且仅有当前驻留的页面。
        const oldest = queue.shift()!;
        evicted = oldest;
        frameIndex = frames.indexOf(oldest);
        explanation = `页 ${page} 缺页且页框已满，页 ${oldest} 最早装入，从下标 ${frameIndex} 的页框淘汰并装入页 ${page}。`;
      } else {
        explanation = `页 ${page} 缺页，装入下标最小的空页框 ${frameIndex}。`;
      }
      frames[frameIndex] = page;
      queue.push(page);
    }

    return {
      step: index + 1, page, hit, evicted, frameIndex, faultCount, explanation,
      frames: [...frames],
      policyState: { kind: 'FIFO', queue: [...queue] },
      scans: [],
    };
  });

  const accesses = sequence.length;
  return {
    ruleVersion: '1.0',
    algorithm: 'FIFO',
    input: { sequence, frameCount },
    initial,
    steps,
    summary: { accesses, hits: accesses - faultCount, faults: faultCount, faultRate: faultCount / accesses },
  };
}

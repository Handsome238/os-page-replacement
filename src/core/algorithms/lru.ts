import type { ExperimentInput, Frame, SimulationResult, Snapshot, StepResult } from '../contracts';

export function runLRU(input: ExperimentInput): SimulationResult {
  const sequence = [...input.sequence];
  const { frameCount } = input;
  const frames: Frame[] = Array(frameCount).fill(null);
  // 最久未访问 -> 最近访问；只保存驻留页，长度等于已占用页框数。
  const recency: number[] = [];
  const initial: Snapshot = { frames: [...frames], policyState: { kind: 'LRU', recency: [] } };
  let faultCount = 0;

  const steps = sequence.map((page, index): StepResult => {
    let frameIndex = frames.indexOf(page);
    const hit = frameIndex !== -1;
    let evicted: number | null = null;
    let explanation: string;

    if (hit) {
      // 命中只更新最近访问顺序：原位置移到尾部，页框不动。
      const position = recency.indexOf(page);
      recency.splice(position, 1);
      recency.push(page);
      explanation = `页 ${page} 已在下标 ${frameIndex} 的页框中，本次命中；最近访问顺序把页 ${page} 移到末尾。`;
    } else {
      faultCount += 1;
      const empty = frames.indexOf(null);
      if (empty !== -1) {
        frameIndex = empty;
        frames[frameIndex] = page;
        recency.push(page);
        explanation = `页 ${page} 缺页，装入下标最小的空页框 ${frameIndex}。`;
      } else {
        // 页框已满：recency 头部是最久未访问页，替换它所在的固定页框。
        evicted = recency.shift()!;
        frameIndex = frames.indexOf(evicted);
        frames[frameIndex] = page;
        recency.push(page);
        explanation = `页 ${page} 缺页且页框已满，页 ${evicted} 最久未访问，从下标 ${frameIndex} 的页框淘汰并装入页 ${page}。`;
      }
    }

    return {
      step: index + 1, page, hit, evicted, frameIndex, faultCount, explanation,
      frames: [...frames],
      policyState: { kind: 'LRU', recency: [...recency] },
      scans: [],
    };
  });

  const accesses = sequence.length;
  return {
    ruleVersion: '1.0',
    algorithm: 'LRU',
    input: { sequence, frameCount },
    initial,
    steps,
    summary: { accesses, hits: accesses - faultCount, faults: faultCount, faultRate: faultCount / accesses },
  };
}

import type { ExperimentInput, SimulationResult } from '../contracts';
import { AlgorithmNotImplementedError } from '../errors';

/** 2号张自豪：实现LRU；每次访问更新最近使用顺序。 */
export function runLRU(_input: ExperimentInput): SimulationResult {
  // TODO：从空页框开始，返回独立的逐步快照、explanation和最终统计。
  // 满框时淘汰最久未访问页；固定页框位置，不能随recency重排。
  throw new AlgorithmNotImplementedError('LRU');
}

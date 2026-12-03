import type { ExperimentInput, SimulationResult } from '../contracts';
import { AlgorithmNotImplementedError } from '../errors';

/** 3号姚志峰：实现Clock；初始hand=0、bits全0，命中置1但不移动指针。 */
export function runClock(_input: ExperimentInput): SimulationResult {
  // TODO：缺页时记录scans；引用位1则清零前移，0则替换，空位则装入。
  // 装入后置1并前移；保留独立快照，解释须与扫描过程对应。
  throw new AlgorithmNotImplementedError('CLOCK');
}

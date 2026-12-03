import type { ExperimentInput, SimulationResult } from '../contracts';
import { AlgorithmNotImplementedError } from '../errors';

/** 1号任务：实现FIFO；命中不改变装入队列，满框时淘汰队首。 */
export function runFIFO(_input: ExperimentInput): SimulationResult {
  // TODO：从空页框开始，返回独立的逐步快照、explanation和最终统计。
  // 用E04A/E04B核对Belady异常，用E05核对每一步。
  throw new AlgorithmNotImplementedError('FIFO');
}

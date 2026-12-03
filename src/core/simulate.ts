import type {
  Algorithm, ComparisonResult, ExperimentInput, Result, SimulationRequest, SimulationResult,
} from './contracts';
import { runFIFO } from './algorithms/fifo';
import { runLRU } from './algorithms/lru';
import { runClock } from './algorithms/clock';
import { validateExperimentInput, validateRequest } from './validation';

const runners: Record<Algorithm, (input: ExperimentInput) => SimulationResult> = {
  FIFO: runFIFO, LRU: runLRU, CLOCK: runClock,
};

export function simulate(request: SimulationRequest): Result<SimulationResult> {
  const checked = validateRequest(request);
  if (!checked.ok) return checked;
  return { ok: true, data: runners[checked.data.algorithm](checked.data) };
}

export function compareAlgorithms(input: ExperimentInput): Result<ComparisonResult> {
  const checked = validateExperimentInput(input);
  if (!checked.ok) return checked;
  const { sequence, frameCount } = checked.data;
  // 每次调用都给独立输入；三种算法自行建立空初始状态。
  const copy = (): ExperimentInput => ({ sequence: [...sequence], frameCount });
  return {
    ok: true,
    data: {
      input: copy(),
      results: [runFIFO(copy()), runLRU(copy()), runClock(copy())],
    },
  };
}

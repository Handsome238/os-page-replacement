import type {
  Algorithm, ExperimentInput, Result, SimulationRequest, ValidationError,
} from './contracts';
import { MAX_FRAME_COUNT, MAX_SEQUENCE_LENGTH, MIN_FRAME_COUNT } from './constants';

function error(
  code: ValidationError['code'],
  field: ValidationError['field'],
  message: string,
  index: number | null = null,
): ValidationError {
  return { code, field, index, message };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype: unknown = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

function checkSequence(value: unknown): Result<number[]> {
  if (!Array.isArray(value)) {
    return { ok: false, errors: [error('INVALID_SEQUENCE', 'sequence', '访问序列必须是数组。')] };
  }
  if (value.length === 0) {
    return { ok: false, errors: [error('EMPTY_SEQUENCE', 'sequence', '请输入访问序列。')] };
  }
  if (value.length > MAX_SEQUENCE_LENGTH) {
    return { ok: false, errors: [error('SEQUENCE_TOO_LONG', 'sequence', '每条序列最多30次访问。')] };
  }
  const errors: ValidationError[] = [];
  const sequence: number[] = [];
  // 使用下标遍历，也能发现稀疏数组中的空缺。
  for (let i = 0; i < value.length; i += 1) {
    const page: unknown = value[i];
    if (typeof page !== 'number' || !Number.isSafeInteger(page) || page < 0) {
      errors.push(error('INVALID_PAGE', 'sequence', `第${i + 1}项必须是非负安全整数。`, i));
    } else {
      sequence.push(page === 0 ? 0 : page);
    }
  }
  return errors.length > 0 ? { ok: false, errors } : { ok: true, data: sequence };
}

export function parseSequence(text: string): Result<number[]> {
  if (typeof text !== 'string') {
    return { ok: false, errors: [error('INVALID_SEQUENCE', 'sequence', '访问序列必须是文本。')] };
  }
  const tokens = text.trim().split(/[\s,，]+/u).filter(Boolean);
  if (tokens.length === 0 || tokens.length > MAX_SEQUENCE_LENGTH) {
    return checkSequence(tokens);
  }
  // 先限制词元写法，避免 Number() 接受科学计数法、正号等输入。
  const pages = tokens.map((token) => /^[0-9]+$/.test(token) ? Number(token) : NaN);
  return checkSequence(pages);
}

export function validateExperimentInput(input: unknown): Result<ExperimentInput> {
  if (!isRecord(input)) {
    return { ok: false, errors: [error('INVALID_REQUEST', 'request', '实验输入必须是普通对象。')] };
  }
  const errors: ValidationError[] = [];
  if (typeof input.frameCount !== 'number' || !Number.isInteger(input.frameCount)
    || input.frameCount < MIN_FRAME_COUNT || input.frameCount > MAX_FRAME_COUNT) {
    errors.push(error('INVALID_FRAME_COUNT', 'frameCount', '页框数必须是2至5之间的整数。'));
  }
  const sequence = checkSequence(input.sequence);
  if (!sequence.ok) errors.push(...sequence.errors);
  if (!sequence.ok || errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { sequence: sequence.data, frameCount: input.frameCount as number } };
}

export function validateRequest(input: unknown): Result<SimulationRequest> {
  if (!isRecord(input)) return validateExperimentInput(input) as Result<SimulationRequest>;
  const errors: ValidationError[] = [];
  if (!['FIFO', 'LRU', 'CLOCK'].includes(input.algorithm as string)) {
    errors.push(error('INVALID_ALGORITHM', 'algorithm', '算法请选择FIFO、LRU或CLOCK。'));
  }
  const common = validateExperimentInput(input);
  if (!common.ok) errors.push(...common.errors);
  if (!common.ok || errors.length > 0) return { ok: false, errors };
  return { ok: true, data: { ...common.data, algorithm: input.algorithm as Algorithm } };
}

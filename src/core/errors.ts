import type { Algorithm } from './contracts';

/** 仅用于初始框架，算法实现后对应入口不再抛出此错误。 */
export class AlgorithmNotImplementedError extends Error {
  readonly algorithm: Algorithm;

  constructor(algorithm: Algorithm) {
    super(`${algorithm}算法尚未接入，当前无法生成实验结果。`);
    this.name = 'AlgorithmNotImplementedError';
    this.algorithm = algorithm;
  }
}

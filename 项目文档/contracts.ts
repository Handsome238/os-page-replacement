// 题目二页面置换模拟 模块接口 1.1
// 所有位置索引从 0 开始；访问步骤 step 从 1 开始。
// 数组均为独立快照；调用方按只读使用。
export type Algorithm = 'FIFO' | 'LRU' | 'CLOCK';
export type Bit = 0 | 1;
export type Frame = number | null;

export interface ExperimentInput {
  sequence: number[];
  frameCount: number;
}
export interface SimulationRequest extends ExperimentInput {
  algorithm: Algorithm;
}
export type PolicyState =
  | { kind: 'FIFO'; queue: number[] }
  | { kind: 'LRU'; recency: number[] }
  | { kind: 'CLOCK'; bits: Bit[]; hand: number };

export interface Snapshot {
  frames: Frame[];
  policyState: PolicyState;
}
export interface ClockScan {
  frameIndex: number;
  pageBefore: Frame;
  bitBefore: Bit;
  action: 'CLEAR_AND_ADVANCE' | 'LOAD' | 'REPLACE';
}
export interface StepResult extends Snapshot {
  step: number;
  page: number;
  hit: boolean;
  evicted: number | null;
  frameIndex: number;
  faultCount: number;
  scans: ClockScan[];
  // 必填非空中文；按访问前状态和本步动作生成，关闭显示时仍保留。
  explanation: string;
}
export interface ViewOptions {
  // 仅控制解释文字；页面首次打开为 false，不参与算法计算或实验导出。
  showExplanation: boolean;
}
export interface SimulationSummary {
  accesses: number;
  hits: number;
  faults: number;
  faultRate: number;
}
export interface SimulationResult {
  ruleVersion: '1.0';
  algorithm: Algorithm;
  input: ExperimentInput;
  initial: Snapshot;
  steps: StepResult[];
  summary: SimulationSummary;
}
export interface ComparisonResult {
  input: ExperimentInput;
  // 固定顺序 FIFO、LRU、CLOCK；三项均为同一输入。
  results: [SimulationResult, SimulationResult, SimulationResult];
}
export type ErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_ALGORITHM'
  | 'INVALID_FRAME_COUNT'
  | 'INVALID_SEQUENCE'
  | 'EMPTY_SEQUENCE'
  | 'SEQUENCE_TOO_LONG'
  | 'INVALID_PAGE';
export interface ValidationError {
  code: ErrorCode;
  field: 'request' | 'algorithm' | 'frameCount' | 'sequence';
  index: number | null;
  message: string;
}
export type Result<T> =
  | { ok: true; data: T }
  | { ok: false; errors: ValidationError[] };

export interface ExportMetadata {
  caseId: string | null;
  codeCommit: string | null;
  // 调用方传入 ISO 8601 UTC 字符串，如 new Date().toISOString()。
  createdAt: string;
}
export interface ExperimentExport {
  formatVersion: '1.1';
  ruleVersion: '1.0';
  evidenceType: 'simulation';
  metadata: ExportMetadata;
  comparison: ComparisonResult;
}

// 接口签名，不是可运行的实现。实际函数放在相应模块。
export declare function parseSequence(text: string): Result<number[]>;
export declare function validateRequest(input: unknown): Result<SimulationRequest>;
export declare function simulate(request: SimulationRequest): Result<SimulationResult>;
export declare function compareAlgorithms(input: ExperimentInput): Result<ComparisonResult>;
export declare function buildExport(
  comparison: ComparisonResult,
  metadata: ExportMetadata
): ExperimentExport;

// 内部算法入口只接收已经校验的输入。
export declare function runFIFO(input: ExperimentInput): SimulationResult;
export declare function runLRU(input: ExperimentInput): SimulationResult;
export declare function runClock(input: ExperimentInput): SimulationResult;

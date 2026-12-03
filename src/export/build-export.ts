import type { ComparisonResult, ExperimentExport, ExportMetadata } from '../core/contracts';

/** 导出完整计算结果；不接收cursor或解释开关，避免丢失实验数据。 */
export function buildExport(
  comparison: ComparisonResult,
  metadata: ExportMetadata,
): ExperimentExport {
  return {
    formatVersion: '1.1',
    ruleVersion: '1.0',
    evidenceType: 'simulation',
    metadata: { ...metadata },
    comparison: structuredClone(comparison),
  };
}

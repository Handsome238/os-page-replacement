import { describe, expect, it } from 'vitest';
import { PRESET_CASES } from '../src/cases';
import { compareAlgorithms } from '../src/core';
import { buildExport } from '../src/export/build-export';

describe('完整实验导出', () => {
  it.each(PRESET_CASES)('$id 保存三种算法全部步骤和解释，导出后快照独立', ({ id, sequence, frameCount }) => {
    const res = compareAlgorithms({ sequence, frameCount });
    if (!res.ok) throw new Error('预置案例无效');
    const metadata = { caseId: id, codeCommit: 'a'.repeat(40), createdAt: new Date(0).toISOString() };
    const data = buildExport(res.data, metadata);
    expect(JSON.parse(JSON.stringify(data))).toEqual({
      formatVersion: '1.1', ruleVersion: '1.0', evidenceType: 'simulation',
      metadata, comparison: res.data,
    });
    expect(data.comparison.results.map(r => r.algorithm)).toEqual(['FIFO', 'LRU', 'CLOCK']);
    for (const result of data.comparison.results) {
      expect(result.steps).toHaveLength(sequence.length);
      expect(result.steps.every(step => step.explanation.trim().length > 0)).toBe(true);
      expect(result.steps.at(-1)?.faultCount).toBe(result.summary.faults);
    }
    data.comparison.results[0].steps[0]!.frames[0] = -1;
    data.metadata.caseId = null;
    expect(res.data.results[0].steps[0]!.frames[0]).toBe(sequence[0]);
    expect(metadata.caseId).toBe(id);
  });
});

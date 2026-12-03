import { describe, expect, it } from 'vitest';
import { parseSequence, validateExperimentInput, validateRequest } from '../src/core/validation';

describe('访问序列解析', () => {
  it('接受中文逗号、换行、前导零和页号0', () => {
    expect(parseSequence(' 0，1\n02 ,, 3 ')).toEqual({ ok: true, data: [0, 1, 2, 3] });
  });

  it.each(['1e2', '+2', '-0', '-2', '2.0', '０', 'Infinity', '9007199254740992'])('拒绝非法页号%s并指出位置', (token) => {
    const result = parseSequence(`1 ${token} 3`);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors).toMatchObject([{ code: 'INVALID_PAGE', index: 1 }]);
  });

  it.each([
    [' ,， \n ', 'EMPTY_SEQUENCE'],
    [Array(31).fill('1').join(' '), 'SEQUENCE_TOO_LONG'],
  ])('检查空或超长输入', (input, code) => {
    const result = parseSequence(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((e) => e.code)).toEqual([code]);
  });
});

describe('运行入口校验', () => {
  it('按算法、页框数、序列的顺序报告错误', () => {
    const result = validateRequest({ algorithm: 'fifo', frameCount: '3', sequence: [1, -2, 2.5] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map(({ code, index }) => [code, index])).toEqual([
      ['INVALID_ALGORITHM', null], ['INVALID_FRAME_COUNT', null], ['INVALID_PAGE', 1], ['INVALID_PAGE', 2],
    ]);
  });

  it.each([null, [], new Date(), 'text'])('拒绝非普通对象', (input) => {
    const result = validateRequest(input);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[0]?.code).toBe('INVALID_REQUEST');
  });

  it('不漏过稀疏数组中的空项', () => {
    const result = validateExperimentInput({ sequence: Array(2), frameCount: 3 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.map((e) => e.index)).toEqual([0, 1]);
  });

  it.each([1, 6, 2.5, NaN])('拒绝范围外或非整数页框数', (frameCount) => {
    expect(validateExperimentInput({ sequence: [1], frameCount }).ok).toBe(false);
  });

  it('比较输入无需algorithm，返回数组副本', () => {
    const input = { sequence: [0, 1, Number.MAX_SAFE_INTEGER], frameCount: 5 };
    const result = validateExperimentInput(input);
    expect(result.ok).toBe(true);
    if (result.ok) {
      result.data.sequence[0] = 8;
      expect(input.sequence[0]).toBe(0);
    }
  });
});

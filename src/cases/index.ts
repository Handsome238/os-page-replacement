import type { ExperimentInput } from '../core/contracts';

export interface PresetCase extends ExperimentInput {
  id: string;
  name: string;
  description: string;
}

// 这里只保存输入，不把计划书中的预期结果当成程序运行结果。
export const PRESET_CASES: PresetCase[] = [
  {
    id: 'E01', name: '循环访问', frameCount: 3,
    sequence: [1, 2, 3, 4, 1, 2, 3, 4, 1, 2, 3, 4],
    description: '四个页面循环访问，可把页框数改为4进行对照。',
  },
  {
    id: 'E02', name: '局部集中', frameCount: 3,
    sequence: [1, 2, 1, 2, 3, 1, 2, 1, 2, 4, 1, 2],
    description: '页面1和2被反复访问，观察常用页面能否保留。',
  },
  {
    id: 'E03', name: '局部访问与扫描', frameCount: 3,
    sequence: [1, 2, 1, 2, 3, 4, 5, 6, 1, 2, 1, 2],
    description: '在局部访问之间插入一次性扫描，再观察返回后的缺页。',
  },
  {
    id: 'E04A', name: 'Belady对照 · 3页框', frameCount: 3,
    sequence: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
    description: '与E04B使用相同序列，比较页框数量变化的影响。',
  },
  {
    id: 'E04B', name: 'Belady对照 · 4页框', frameCount: 4,
    sequence: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
    description: '与E04A对照，验证FIFO是否出现Belady异常。',
  },
  {
    id: 'E05', name: '手算短例', frameCount: 3,
    sequence: [1, 2, 3, 1, 4, 2],
    description: '六次访问，适合核对轨迹、淘汰原因和Clock扫描。',
  },
];

import type { Algorithm, ComparisonResult, PolicyState, SimulationResult, StepResult } from '../core';

export const policies = {
  FIFO: { name: 'FIFO', description: '先进先出' },
  LRU: { name: 'LRU', description: '最近最少使用' },
  CLOCK: { name: 'Clock', description: '时钟置换' },
} satisfies Record<Algorithm, { name: string; description: string }>;

function part(tag: string, className: string, text?: string): HTMLElement {
  const node = document.createElement(tag);
  node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// 每一列对应一次访问。轨迹可完整预览，当前状态和三算法统计只读取游标处的快照。
export function drawTrace(viewport: HTMLElement, result: SimulationResult): void {
  const board = part('div', 'board');
  const labels = part('div', 'axis');
  const rowNames = ['步骤', '访问页', ...result.initial.frames.map((_, i) => '页框 ' + i), '结果', '累计缺页'];
  board.style.setProperty('--frames', String(result.input.frameCount));
  for (const label of rowNames) labels.append(part('span', '', label));
  board.append(labels);

  const digits = Math.max(...result.input.sequence.map(page => String(page).length));
  board.style.setProperty('--column-width', Math.max(48, digits * 11 + 24) + 'px');
  for (const step of result.steps) {
    const column = document.createElement('button');
    column.className = 'visit';
    column.dataset.step = String(step.step);
    const outcome = step.hit ? '命中' : '缺页';
    const occupants = step.frames.map(page => page ?? '空').join('、');
    column.setAttribute('aria-label',
      `第 ${step.step} 步，访问页 ${step.page}，${outcome}，页框依次为 ${occupants}，累计缺页 ${step.faultCount} 次`);
    column.append(part('span', 'step-no', String(step.step).padStart(2, '0')),
      part('span', 'request', String(step.page)));
    step.frames.forEach((page, frame) => {
      const cell = part('span', 'frame', page === null ? '–' : String(page));
      if (page === null) cell.classList.add('vacant');
      if (frame === step.frameIndex) cell.classList.add(step.hit ? 'hit' : 'loaded');
      column.append(cell);
    });
    column.append(part('span', step.hit ? 'outcome hit' : 'outcome miss', outcome));
    column.append(part('span', 'fault-count', String(step.faultCount)));
    board.append(column);
  }
  viewport.replaceChildren(board);
  viewport.scrollLeft = 0;
}

export function selectStep(viewport: HTMLElement, cursor: number): void {
  const columns = viewport.querySelectorAll<HTMLButtonElement>('.visit');
  for (const column of columns) {
    const step = Number(column.dataset.step);
    column.setAttribute('aria-pressed', String(step === cursor));
    column.classList.toggle('upcoming', cursor > 0 && step > cursor);
  }
  const current = columns[cursor - 1];
  if (!current) {
    viewport.scrollLeft = 0;
    return;
  }
  // 只滚动轨迹本身，以免在手机上翻步时把下方的操作键滚出屏幕。
  const visible = viewport.getBoundingClientRect();
  const selected = current.getBoundingClientRect();
  const leftEdge = viewport.querySelector('.axis')!.getBoundingClientRect().right + 4;
  if (selected.left < leftEdge) viewport.scrollLeft -= leftEdge - selected.left;
  else if (selected.right > visible.right) viewport.scrollLeft += selected.right - visible.right;
}

function addDetail(parent: HTMLElement, label: string, value: string): void {
  const item = part('span', 'detail');
  item.append(part('span', 'detail-label', label), part('strong', '', value));
  parent.append(item);
}

function drawPolicy(parent: HTMLElement, state: PolicyState, step?: StepResult): void {
  if (state.kind !== 'CLOCK') {
    const pages = state.kind === 'FIFO' ? state.queue : state.recency;
    const label = state.kind === 'FIFO' ? '装入队列' : '访问顺序';
    addDetail(parent, label, pages.length ? pages.join(' → ') : '空');
    return;
  }
  addDetail(parent, '引用位', state.bits.join('  '));
  addDetail(parent, '指针', '页框 ' + state.hand);
  if (!step) return;
  const action = { LOAD: '装入', CLEAR_AND_ADVANCE: '清零', REPLACE: '置换' };
  const scans = step.scans.map(scan => `框 ${scan.frameIndex} ${action[scan.action]}`);
  addDetail(parent, '扫描', scans.join(' → ') || '命中，未扫描');
}

export function drawCurrent(parent: HTMLElement, result: SimulationResult, cursor: number, explain: boolean): void {
  const step = result.steps[cursor - 1];
  const details = part('div', 'details');
  const position = part('span', 'position', step ? `第 ${cursor} 步` : '初始状态');
  details.append(position);
  addDetail(details, '访问页', step ? String(step.page) : '—');
  addDetail(details, '淘汰页', String(step?.evicted ?? '—'));
  drawPolicy(details, step?.policyState ?? result.initial.policyState, step);
  parent.replaceChildren(details);
  if (step && explain) parent.append(part('p', 'explanation', step.explanation));
}

export function drawComparison(
  body: HTMLTableSectionElement, comparison: ComparisonResult, cursor: number,
  selected: Algorithm, explain: boolean,
): void {
  body.replaceChildren();
  for (const result of comparison.results) {
    const step = result.steps[cursor - 1];
    const state = step ?? result.initial;
    const faults = step?.faultCount ?? 0;
    const rate = cursor ? (faults / cursor * 100).toFixed(2) + '%' : '—';
    const row = body.insertRow();
    row.classList.toggle('selected', result.algorithm === selected);
    const heading = document.createElement('th');
    heading.scope = 'row';
    const choose = document.createElement('button');
    choose.className = 'pick-policy';
    choose.dataset.algorithm = result.algorithm;
    choose.textContent = policies[result.algorithm].name;
    choose.setAttribute('aria-pressed', String(selected === result.algorithm));
    heading.append(choose);
    row.append(heading);

    const occupants = part('div', 'occupants');
    for (const page of state.frames) {
      occupants.append(part('span', page === null ? 'empty-slot' : '', String(page ?? '–')));
    }
    row.insertCell().append(occupants);
    row.insertCell().textContent = String(step?.evicted ?? '—');
    row.insertCell().textContent = String(cursor - faults);
    row.insertCell().textContent = String(faults);
    const meter = part('div', 'rate');
    const bar = part('span', 'track');
    const fill = part('span', 'fill');
    fill.style.width = cursor ? rate : '0%';
    bar.append(fill);
    meter.append(bar, part('span', '', rate));
    row.insertCell().append(meter);
    for (const [index, label] of ['淘汰页', '命中次数', '缺页次数', '缺页率'].entries()) {
      row.cells[index + 2]!.dataset.label = label;
    }
    if (explain && step) {
      const detail = body.insertRow();
      detail.className = 'comparison-explanation';
      const cell = detail.insertCell();
      cell.colSpan = 6;
      cell.textContent = policies[result.algorithm].name + ' · ' + step.explanation;
    }
  }
}

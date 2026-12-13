import { PRESET_CASES } from '../cases';
import { compareAlgorithms, parseSequence } from '../core';
import type { Algorithm, ComparisonResult } from '../core';
import { MAX_FRAME_COUNT, MAX_SEQUENCE_LENGTH, MIN_FRAME_COUNT } from '../core/constants';
import { buildExport } from '../export/build-export';
import template from './lab.html?raw';
import { drawComparison, drawCurrent, drawTrace, policies, selectStep } from './trace';

export function mountApp(container: HTMLElement): void {
  container.innerHTML = template;

  function get<T extends HTMLElement>(selector: string): T {
    const found = container.querySelector<T>(selector);
    if (!found) throw new Error('缺少页面元素 ' + selector);
    return found;
  }

  const preset = get<HTMLSelectElement>('#preset');
  const sequence = get<HTMLTextAreaElement>('#sequence');
  const toggle = get<HTMLInputElement>('#show-explanation');
  const exportButton = get<HTMLButtonElement>('#export');
  const feedback = get('#feedback');
  const viewport = get('#trace-scroll');
  const previous = get<HTMLButtonElement>('#previous');
  const next = get<HTMLButtonElement>('#next');
  const run = get<HTMLButtonElement>('#run-current');
  const reset = get<HTMLButtonElement>('#reset');
  const comparisonBody = get<HTMLTableSectionElement>('#comparison-body');
  const guide = get<HTMLDialogElement>('#guide');
  const codeCommit = import.meta.env.VITE_CODE_COMMIT || null;
  get('#build-version').textContent = codeCommit ? '程序版本 ' + codeCommit : '本地预览 · 未记录提交编号';
  let comparison: ComparisonResult | null = null;
  let selected: Algorithm = 'FIFO';
  let cursor = 0;
  toggle.checked = false;

  for (const item of PRESET_CASES) {
    preset.add(new Option(item.id + ' · ' + item.name, item.id));
  }
  for (let count = MIN_FRAME_COUNT; count <= MAX_FRAME_COUNT; count++) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="frames" value="${count}"><span>${count}</span>`;
    get('#frame-count').append(label);
  }
  for (const [id, policy] of Object.entries(policies)) {
    const label = document.createElement('label');
    label.innerHTML = `<input type="radio" name="algorithm" value="${id}">
      <strong>${policy.name}</strong><span>${policy.description}</span>`;
    get('#algorithm').append(label);
  }
  get<HTMLInputElement>('[name="algorithm"][value="FIFO"]').checked = true;

  function refresh(): void {
    const result = comparison?.results.find(item => item.algorithm === selected);
    const length = result?.steps.length ?? 0;
    const policy = policies[selected];
    get('#algorithm-name').textContent = policy.name;
    get('#algorithm-description').textContent = ' · ' + policy.description;
    get('#progress').textContent = comparison ? `已执行 ${cursor} / ${length} 步` : '等待输入';
    exportButton.disabled = !comparison;
    reset.disabled = previous.disabled = cursor === 0;
    next.disabled = cursor >= length;
    run.disabled = !comparison || cursor === length;
    if (!comparison || !result) {
      get('#trace-mode').textContent = '等待有效序列';
      viewport.replaceChildren();
      get('#current').replaceChildren();
      comparisonBody.replaceChildren();
      return;
    }
    get('#trace-mode').textContent = cursor === 0
      ? '完整预览 · 点击任意列查看该步'
      : `第 ${cursor} / ${length} 步` + (cursor === length ? ' · 已完成' : '');
    selectStep(viewport, cursor);
    drawCurrent(get('#current'), result, cursor, toggle.checked);
    drawComparison(comparisonBody, comparison, cursor, selected, toggle.checked);
  }

  function showAlgorithm(algorithm: Algorithm): void {
    selected = algorithm;
    get<HTMLInputElement>(`[name="algorithm"][value="${algorithm}"]`).checked = true;
    const result = comparison?.results.find(item => item.algorithm === algorithm);
    if (result) drawTrace(viewport, result);
    refresh();
  }

  // 输入上限为 30 步，可在编辑时直接更新整张预览。三种算法共用一个展示进度。
  function updateInput(): void {
    cursor = 0;
    comparison = null;
    const parsed = parseSequence(sequence.value);
    const count = sequence.value.split(/[\s,，]+/u).filter(Boolean).length;
    get('#sequence-count').textContent = `${count} / ${MAX_SEQUENCE_LENGTH}`;
    const frameCount = Number(get<HTMLInputElement>('[name="frames"]:checked').value);
    const checked = parsed.ok ? compareAlgorithms({ sequence: parsed.data, frameCount }) : parsed;
    feedback.textContent = checked.ok ? '' : checked.errors.map(error => error.message).join(' ');
    sequence.setAttribute('aria-invalid', String(!checked.ok));
    feedback.classList.toggle('error', !checked.ok);
    if (checked.ok) comparison = checked.data;
    showAlgorithm(selected);
  }

  function loadPreset(): void {
    const item = PRESET_CASES.find(entry => entry.id === preset.value);
    if (item) {
      sequence.value = item.sequence.join(' ');
      get<HTMLInputElement>(`[name="frames"][value="${item.frameCount}"]`).checked = true;
    } else {
      sequence.focus();
      sequence.select();
    }
    updateInput();
  }

  function jump(step: number): void {
    if (!comparison) return;
    cursor = Math.max(0, Math.min(step, comparison.input.sequence.length));
    refresh();
  }

  function editInput(): void {
    preset.value = '';
    updateInput();
  }
  preset.addEventListener('change', loadPreset);
  sequence.addEventListener('input', editInput);
  get('#frame-count').addEventListener('change', editInput);
  get('#check-input').addEventListener('click', () => {
    if (!comparison) {
      sequence.focus();
      return;
    }
    const { sequence: pages, frameCount } = comparison.input;
    feedback.textContent = `输入有效，${pages.length} 次访问，${frameCount} 个页框`;
  });
  get('#algorithm').addEventListener('change', () => {
    showAlgorithm(get<HTMLInputElement>('[name="algorithm"]:checked').value as Algorithm);
  });
  comparisonBody.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('[data-algorithm]');
    if (!button) return;
    showAlgorithm(button.dataset.algorithm as Algorithm);
    get<HTMLButtonElement>('.pick-policy[aria-pressed="true"]').focus({ preventScroll: true });
  });
  toggle.addEventListener('change', refresh);
  new ResizeObserver(() => {
    if (cursor) selectStep(viewport, cursor);
  }).observe(viewport);
  viewport.addEventListener('click', event => {
    const button = (event.target as Element).closest<HTMLButtonElement>('.visit');
    if (button) jump(Number(button.dataset.step));
  });
  viewport.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const index = Number((event.target as HTMLElement).dataset.step);
    if (!index) return;
    event.preventDefault();
    const target = index + (event.key === 'ArrowLeft' ? -1 : 1);
    jump(target);
    viewport.querySelector<HTMLButtonElement>(`[data-step="${cursor}"]`)?.focus({ preventScroll: true });
  });
  previous.addEventListener('click', () => jump(cursor - 1));
  next.addEventListener('click', () => jump(cursor + 1));
  run.addEventListener('click', () => jump(comparison?.input.sequence.length ?? 0));
  reset.addEventListener('click', () => jump(0));
  get('#guide-open').addEventListener('click', () => guide.showModal());
  get('#guide-close').addEventListener('click', () => guide.close());

  exportButton.addEventListener('click', () => {
    if (!comparison) return;
    const output = buildExport(comparison, {
      caseId: preset.value || null,
      codeCommit,
      createdAt: new Date().toISOString(),
    });
    const file = new Blob([JSON.stringify(output, null, 2)], { type: 'application/json;charset=utf-8' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `${preset.value || 'custom'}-comparison.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  });

  preset.value = 'E05';
  loadPreset();
}

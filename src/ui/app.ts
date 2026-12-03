import { PRESET_CASES } from '../cases';
import { parseSequence, simulate, validateExperimentInput } from '../core';
import type { Algorithm, ExperimentInput, SimulationResult, ViewOptions } from '../core/contracts';
import { AlgorithmNotImplementedError } from '../core/errors';
import { MAX_FRAME_COUNT, MIN_FRAME_COUNT } from '../core/constants';

const ALGORITHMS: Algorithm[] = ['FIFO', 'LRU', 'CLOCK'];

/** 5号钱俊企在此基础上接入单步轨迹、完整比较、Clock可视化和文件下载。 */
export function mountApp(container: HTMLElement): void {
  container.innerHTML = [
    '<main class="lab">',
    '  <header class="page-header">',
    '    <div><p class="eyebrow">操作系统课程实践 / 题目二</p><h1>页面置换实验</h1>',
    '    <p class="intro">观察页面如何装入与淘汰，比较不同访问方式下的缺页现象。</p></div>',
    '    <span class="project-state">初始框架</span>',
    '  </header>',
    '  <p class="framework-note">基础工程已就绪。三个算法接入后，可在这里分别试跑；单步展示和实验导出待继续完成。</p>',
    '  <section class="input-section" aria-labelledby="input-title">',
    '    <div class="section-heading"><h2 id="input-title">设置实验输入</h2><span>页号为非负整数 · 最多30次访问</span></div>',
    '    <div class="control-grid">',
    '      <label>预置案例<select id="preset"><option value="">自定义序列</option></select></label>',
    '      <label>页框数<input id="frame-count" type="number" min="2" max="5" step="1" value="3" aria-describedby="feedback" /></label>',
    '      <label>当前算法<select id="algorithm"><option value="FIFO">FIFO</option><option value="LRU">LRU</option><option value="CLOCK">Clock</option></select></label>',
    '    </div>',
    '    <label class="sequence-label" for="sequence">访问序列</label>',
    '    <textarea id="sequence" rows="2" spellcheck="false" aria-describedby="sequence-hint feedback"></textarea>',
    '    <p id="sequence-hint" class="hint">使用空格、换行或逗号分隔页号。</p>',
    '    <div class="input-actions"><button id="check-input" class="button secondary">检查输入</button>',
    '      <button id="run-current" class="button primary">运行当前算法</button>',
    '      <button id="reset" class="button quiet">重置</button></div>',
    '    <p id="feedback" class="feedback" role="status" aria-live="polite">选择一个案例，先检查输入。</p>',
    '  </section>',
    '  <section class="result-section" aria-labelledby="frames-title">',
    '    <div class="section-heading"><h2 id="frames-title">初始页框</h2>',
    '      <label class="switch-label"><input id="show-explanation" type="checkbox" role="switch" /><span>显示解释</span></label></div>',
    '    <div id="frames" class="frames" aria-label="固定页框位置"></div>',
    '    <p id="result-hint" class="hint">尚未运行，页框为空。</p>',
    '    <p id="explanation" class="explanation" hidden></p>',
    '  </section>',
    '  <section class="comparison-section" aria-labelledby="comparison-title">',
    '    <div class="section-heading"><h2 id="comparison-title">结果比较</h2><span>同一输入下的实际运行结果</span></div>',
    '    <div class="table-scroll"><table><caption class="sr-only">算法缺页统计</caption>',
    '      <thead><tr><th scope="col">算法</th><th scope="col">访问次数</th><th scope="col">缺页次数</th><th scope="col">缺页率</th></tr></thead>',
    '      <tbody id="comparison-body"></tbody></table></div>',
    '    <p class="hint">“—”表示该算法尚未运行；修改输入后，已有结果会清空。</p>',
    '  </section>',
    '  <footer>页面置换算法模拟 <span>FIFO / LRU / Clock</span></footer>',
    '</main>',
  ].join('');

  function element<T extends HTMLElement>(selector: string): T {
    const found = container.querySelector<T>(selector);
    if (!found) throw new Error('缺少页面元素：' + selector);
    return found;
  }

  const preset = element<HTMLSelectElement>('#preset');
  const frameCount = element<HTMLInputElement>('#frame-count');
  const algorithm = element<HTMLSelectElement>('#algorithm');
  const sequence = element<HTMLTextAreaElement>('#sequence');
  const feedback = element<HTMLParagraphElement>('#feedback');
  const toggle = element<HTMLInputElement>('#show-explanation');
  const view: ViewOptions = { showExplanation: false };
  let results: Partial<Record<Algorithm, SimulationResult>> = {};
  let displayInitial = false;
  toggle.checked = false;

  for (const item of PRESET_CASES) {
    const option = document.createElement('option');
    option.value = item.id;
    option.textContent = item.id + ' · ' + item.name;
    preset.append(option);
  }

  function notify(message: string, isError = false): void {
    feedback.textContent = message;
    feedback.dataset.kind = isError ? 'error' : 'info';
  }

  function readInput(): ExperimentInput | null {
    const parsed = parseSequence(sequence.value);
    if (!parsed.ok) {
      notify('输入有误：' + parsed.errors.map((e) => e.message).join(' '), true);
      sequence.focus();
      return null;
    }
    const checked = validateExperimentInput({ sequence: parsed.data, frameCount: Number(frameCount.value) });
    if (!checked.ok) {
      notify('输入有误：' + checked.errors.map((e) => e.message).join(' '), true);
      frameCount.focus();
      return null;
    }
    return checked.data;
  }

  function render(): void {
    const result = results[algorithm.value as Algorithm];
    const last = displayInitial ? undefined : result?.steps.at(-1);
    const count = Number(frameCount.value);
    const frames = element<HTMLDivElement>('#frames');
    frames.replaceChildren();
    if (Number.isInteger(count) && count >= MIN_FRAME_COUNT && count <= MAX_FRAME_COUNT) {
      for (let i = 0; i < count; i += 1) {
        const slot = document.createElement('div');
        slot.className = 'frame';
        const value = document.createElement('strong');
        value.textContent = last?.frames[i] == null ? '空' : String(last.frames[i]);
        const label = document.createElement('span');
        label.textContent = '页框 ' + i;
        slot.append(value, label);
        frames.append(slot);
      }
    }
    element('#frames-title').textContent = last ? '最终页框' : '初始页框';
    element('#result-hint').textContent = last
      ? '已完成 ' + result!.summary.accesses + ' 次访问，页框按固定位置展示。'
      : '尚未展示运行过程，页框为空。';
    const explanation = element<HTMLParagraphElement>('#explanation');
    explanation.hidden = !view.showExplanation || !last;
    explanation.textContent = last?.explanation ?? '';

    const tbody = element<HTMLTableSectionElement>('#comparison-body');
    tbody.replaceChildren();
    for (const name of ALGORITHMS) {
      const summary = displayInitial ? undefined : results[name]?.summary;
      const row = document.createElement('tr');
      const values = [name === 'CLOCK' ? 'Clock' : name,
        summary ? String(summary.accesses) : '—',
        summary ? String(summary.faults) : '—',
        summary ? (summary.faultRate * 100).toFixed(2) + '%' : '—'];
      for (const [index, value] of values.entries()) {
        const cell = document.createElement(index === 0 ? 'th' : 'td');
        if (cell instanceof HTMLTableCellElement && index === 0) cell.scope = 'row';
        cell.textContent = value;
        row.append(cell);
      }
      tbody.append(row);
    }
  }

  function invalidate(): void {
    results = {};
    displayInitial = false;
    render();
  }

  function loadPreset(id: string): void {
    const selected = PRESET_CASES.find((item) => item.id === id);
    if (!selected) return;
    preset.value = selected.id;
    sequence.value = selected.sequence.join(' ');
    frameCount.value = String(selected.frameCount);
    element('#sequence-hint').textContent = selected.description;
    invalidate();
    notify('已载入' + selected.id + '，可先检查输入。');
  }

  for (const field of [sequence, frameCount]) {
    field.addEventListener('input', () => {
      preset.value = '';
      element('#sequence-hint').textContent = '使用空格、换行或逗号分隔页号，最多30次访问。';
      invalidate();
      notify('输入已修改，请重新运行。');
    });
  }
  preset.addEventListener('change', () => loadPreset(preset.value));
  algorithm.addEventListener('change', render);
  toggle.addEventListener('change', () => {
    view.showExplanation = toggle.checked;
    render();
  });
  element('#check-input').addEventListener('click', () => {
    const input = readInput();
    if (input) notify('输入有效：' + input.sequence.length + '次访问，' + input.frameCount + '个页框。');
  });
  element('#run-current').addEventListener('click', () => {
    const input = readInput();
    if (!input) return;
    const selected = algorithm.value as Algorithm;
    try {
      const result = simulate({ ...input, algorithm: selected });
      if (!result.ok) {
        notify(result.errors.map((e) => e.message).join(' '), true);
        return;
      }
      results[selected] = result.data;
      displayInitial = false;
      render();
      notify(selected + '运行完成。当前展示最终状态，逐步展示可继续接入。');
    } catch (error) {
      if (error instanceof AlgorithmNotImplementedError) {
        notify(error.message, true);
      } else {
        notify('运行失败，请检查算法模块的返回结果。', true);
        console.error(error);
      }
    }
  });
  element('#reset').addEventListener('click', () => {
    displayInitial = true;
    render();
    notify('已回到初始显示，保留输入、已计算结果和解释开关选择。');
  });
  loadPreset('E05');
}

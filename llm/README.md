# 模型交互记录

小组报告第 5 页按以下编号引用五段记录。03、04 分别检查 E05 的扫描和命中。05 接着 02 的问题，用两个页框做了一次对照。

| 记录 | 问题 | 核验依据 |
|---|---|---|
| [01](01-lru-recency.md) | LRU 命中后是否要移动物理页框 | [E05 第 4、5 步](../experiments/manual/E05-手算表.md) |
| [02](02-lru-frame-count.md) | 加页框是否总会减少缺页，LRU 是否总能胜出 | [E04 容量对照](../experiments/manual/E04-Belady对照.md)及 [E05 反例](../experiments/outputs/final/E05-comparison.json) |
| [03](03-clock.md) | Clock 扫描一圈后如何置换 | [E05 第 5 步的四次扫描](../experiments/manual/CLOCK-experiment.md) |
| [04](04-clock-hit-hand.md) | Clock 命中是否移动指针 | [E05 第 4 步与第 5 步](../experiments/outputs/final/E05-comparison.json) |
| [05](05-fifo-lru-last-page.md) | 只改最后一个页号，FIFO 和 LRU 谁会少缺页一次 | [末项为 2](../experiments/outputs/llm-05/last-2.json) 和 [末项为 1](../experiments/outputs/llm-05/last-1.json) |

原记录 04 只注明 DeepSeek，未注明更细的模型版本。算法规则和实验结论以本组约定、手算及实际输出为依据。

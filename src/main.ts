import './styles.css';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('缺少页面挂载节点。');
app.innerHTML = '<main><p>操作系统课程实践 · 题目二</p><h1>页面置换实验</h1><p>工程已启动，接下来接入算法与实验页面。</p></main>';

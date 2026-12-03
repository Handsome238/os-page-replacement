import './styles.css';
import { mountApp } from './ui/app';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('缺少页面挂载节点。');
mountApp(app);

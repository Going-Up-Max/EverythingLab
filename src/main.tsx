import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/global.css';
import './styles/m-science.css';
import './styles/m-whatif.css';
import './styles/m-body.css';
import './styles/m-space.css';
import './styles/m-math.css';
import './styles/m-nature.css';
import './styles/m-everyday.css';
import './styles/m-history.css';
import './styles/m-visual.css';
import './styles/m-brain.css';
import './styles/m-creative.css';
import './styles/m-chem.css';
import './styles/m-tech.css';
import './styles/m-tools.css';

const root = document.getElementById('root')!;
root.textContent = '';   // replace the prerendered crawler fallback
createRoot(root).render(<App />);

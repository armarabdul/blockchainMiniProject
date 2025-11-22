import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

console.log('Main.jsx loading...');
console.log('Root element:', document.getElementById('root'));

try {
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
  console.log('App rendered successfully');
} catch (error) {
  console.error('Error rendering app:', error);
}

import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './styles.css'

window.__boot?.('搭建园区 / Building the campus', 60)
createRoot(document.getElementById('root')).render(<App />)

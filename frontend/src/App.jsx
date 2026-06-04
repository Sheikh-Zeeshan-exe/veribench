// App.jsx — Root component with routing setup.

import { Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import ModelDetail from './pages/ModelDetail.jsx'

function App() {
  return (
    <div className="min-h-screen bg-vb-bg">
      <Navbar />
      <main>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/model/:modelName" element={<ModelDetail />} />
        </Routes>
      </main>
    </div>
  )
}

export default App

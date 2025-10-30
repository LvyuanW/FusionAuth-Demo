import { useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Home from './routes/Home'
import AuthCallback from './routes/AuthCallback'
import AppSelector from './routes/AppSelector'
import App3Welcome from './routes/App3Welcome'
import AppGuard from './components/AppGuard'

// App IDs 配置
const APP_IDS = {
  APP2: 'af2d74ae-26d5-45eb-a3a0-735f41b7e3f1',  // Default App 2
  APP3: 'bf4d6c2f-5d77-4a5b-9353-78cbcf103af3',  // Default App 3
}

function RedirectToAdmin() {
  useEffect(() => {
    window.location.href = 'http://localhost:9011/admin/'
  }, [])
  return null
}

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<AppSelector />} />
        <Route path="/app1" element={<RedirectToAdmin />} />
        <Route path="/app2" element={
          <AppGuard requiredAppId={APP_IDS.APP2}>
            <Home />
          </AppGuard>
        } />
        <Route path="/app3" element={
          <AppGuard requiredAppId={APP_IDS.APP3}>
            <App3Welcome />
          </AppGuard>
        } />
        <Route path="/auth/callback" element={<AuthCallback />} />
      </Routes>
    </Router>
  )
}

export default App

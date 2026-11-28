import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './AuthContext'
import Nav from './components/Nav'
import Login from './pages/Login'
import Signup from './pages/Signup'
import MyBets from './pages/MyBets'
import AdminCreate from './pages/AdminCreate'
import './App.css'

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Nav />
        <main className="page">
          <Routes>
            <Route path="/" element={<p>Markets list coming next.</p>} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/my-bets" element={<MyBets />} />
            <Route path="/admin/create" element={<AdminCreate />} />
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
  )
}

export default App
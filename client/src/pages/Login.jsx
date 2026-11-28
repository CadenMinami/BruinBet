import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'

function Login() {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const { login } = useAuth()
    const navigate = useNavigate()

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        try {
            const data = await api('/auth/login', { method: 'POST', body: { email, password } })
            login(data.token, data.user)
            navigate('/')
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h1>Log in</h1>
            <label>
                UCLA email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
                Password
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p className="error">{error}</p>}
            <button type="submit">Log in</button>
            <p>No account? <Link to="/signup">Sign up</Link></p>
        </form>
    )
}

export default Login
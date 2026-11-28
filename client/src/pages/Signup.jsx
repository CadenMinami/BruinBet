import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'

function Signup() {
    const [username, setUsername] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const { login } = useAuth()
    const navigate = useNavigate()

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        try {
            const data = await api('/auth/signup', { method: 'POST', body: { username, email, password } })
            login(data.token, data.user)
            navigate('/')
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <form className="auth-form" onSubmit={handleSubmit}>
            <h1>Sign up</h1>
            <p>You start with 1000 B-Coins.</p>
            <label>
                Username
                <input value={username} onChange={(e) => setUsername(e.target.value)} />
            </label>
            <label>
                UCLA email
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>
            <label>
                Password (8+ characters)
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>
            {error && <p className="error">{error}</p>}
            <button type="submit">Create account</button>
            <p>Have an account? <Link to="/login">Log in</Link></p>
        </form>
    )
}

export default Signup
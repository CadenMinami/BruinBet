import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'
import './Comments.css'

// goes at the bottom of the market page: <Comments marketId={market._id} />
// anyone can read, only logged in users get the box to post
function Comments({ marketId }) {
    const { user } = useAuth()
    const [comments, setComments] = useState([])
    const [text, setText] = useState('')
    const [error, setError] = useState('')

    useEffect(() => {
        api(`/markets/${marketId}/comments`)
            .then((data) => setComments(data.comments))
            .catch((err) => setError(err.message))
    }, [marketId])

    async function handleSubmit(e) {
        e.preventDefault()
        setError('')
        try {
            const data = await api(`/markets/${marketId}/comments`, { method: 'POST', body: { text } })
            setComments([...comments, data.comment])
            setText('')
        } catch (err) {
            setError(err.message)
        }
    }

    return (
        <section className="comments">
            <h2>Comments ({comments.length})</h2>
            {comments.length === 0 && <p>No comments yet.</p>}
            <ul>
                {comments.map((comment) => (
                    <li key={comment._id}>
                        <strong>{comment.user.username}</strong>
                        <span className="comment-time">{new Date(comment.createdAt).toLocaleString()}</span>
                        <p>{comment.text}</p>
                    </li>
                ))}
            </ul>

            {user ? (
                <form onSubmit={handleSubmit}>
                    <textarea
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        maxLength={500}
                        placeholder="What do you think?"
                    />
                    <button type="submit" disabled={!text.trim()}>Post</button>
                </form>
            ) : (
                <p><Link to="/login">Log in</Link> to post a comment.</p>
            )}
            {error && <p className="error">{error}</p>}
        </section>
    )
}

export default Comments

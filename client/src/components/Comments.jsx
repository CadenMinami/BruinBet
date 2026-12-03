// [GenAI Use] Prompt: I want the comment section to resemble Kalshi's layout more, with rounded corners to match the rest of our site. Have the "No comments yet" be underneath the posting box, where actual comments would be if they existed.
// [GenAI Use] Reflection: Before this change, the comments component didn't really match the modern UI present in the rest of the site; I wanted to update it to match the rest of the site more. I moved the "No comments yet" text because it made more sense for it to be a placeholder where comments would be. I didn't like the focus-on styling that the AI originally generated, so I tried to modify it to match the hover effect in other places on the site, where the border would become a darker blue. However, only the bottom border turned blue, because the outer border was styled in a seperate component that wrapped the entire comment section box, not just the posting box. I ended up having to rework the structure of the comment section box such that the posting box was its own container, with the container of the comments below appended underneath.
// [GenAI Use] LLM Response Start
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api } from '../api'
import { useAuth } from '../AuthContext'
import './Comments.css'

const MAX_LENGTH = 500

// "just now", "5m", "3h", "2d", then a date after a week
function timeAgo(date) {
    const seconds = Math.floor((Date.now() - new Date(date)) / 1000)
    if (seconds < 60) return 'just now'
    const minutes = Math.floor(seconds / 60)
    if (minutes < 60) return `${minutes}m`
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return `${hours}h`
    const days = Math.floor(hours / 24)
    if (days < 7) return `${days}d`
    return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

// goes at the bottom of the market page: <Comments marketId={market._id} />
// anyone can read, only logged in users get the box to post
function Comments({ marketId }) {
    const { user } = useAuth()
    const location = useLocation()
    const [comments, setComments] = useState([])
    const [text, setText] = useState('')
    const [error, setError] = useState('')
    const [posting, setPosting] = useState(false)

    useEffect(() => {
        api(`/markets/${marketId}/comments`)
            // server sends oldest first; show newest first under the post box
            .then((data) => setComments([...data.comments].reverse()))
            .catch((err) => setError(err.message))
    }, [marketId])

    async function handleSubmit(e) {
        e.preventDefault()
        if (posting) return
        setError('')
        setPosting(true)
        try {
            const data = await api(`/markets/${marketId}/comments`, { method: 'POST', body: { text } })
            setComments([data.comment, ...comments])
            setText('')
        } catch (err) {
            setError(err.message)
        } finally {
            setPosting(false)
        }
    }

    return (
        <section className="comments" aria-labelledby="comments-heading">
            <h2 id="comments-heading" className="comments-title">
                Comments <span className="comments-count">{comments.length}</span>
            </h2>

            <div className="comments-box">
                <div className="comment-compose">
                    {user ? (
                        <form onSubmit={handleSubmit}>
                            <textarea
                                aria-label="Write a comment"
                                value={text}
                                onChange={(e) => setText(e.target.value)}
                                maxLength={MAX_LENGTH}
                                placeholder="What's your take?"
                            />
                            <div className="comment-compose-actions">
                                <span className="comment-length">{text.length}/{MAX_LENGTH}</span>
                                <button type="submit" className="comment-post" disabled={!text.trim() || posting}>
                                    {posting ? 'Posting…' : 'Post'}
                                </button>
                            </div>
                        </form>
                    ) : (
                        <p className="comment-login">
                            <Link to="/login" state={{ from: location.pathname }}>Log in</Link> to join the conversation.
                        </p>
                    )}
                </div>

                <div className="comments-feed">
                    {error && <p className="error comments-error" role="alert">{error}</p>}

                    {comments.length === 0 ? (
                        <p className="comments-empty">No comments yet. Be the first to make a call.</p>
                    ) : (
                        <ul className="comment-list">
                            {comments.map((comment) => (
                                <li key={comment._id} className="comment">
                                    <span className="avatar" aria-hidden="true">
                                        {comment.user.username.charAt(0).toUpperCase()}
                                    </span>
                                    <div className="comment-body">
                                        <div className="comment-header">
                                            <strong>{comment.user.username}</strong>
                                            <time
                                                className="comment-time"
                                                dateTime={comment.createdAt}
                                                title={new Date(comment.createdAt).toLocaleString()}
                                            >
                                                {timeAgo(comment.createdAt)}
                                            </time>
                                        </div>
                                        <p className="comment-text">{comment.text}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}

                </div>
                
            </div>
        </section>
    )
}

export default Comments
// [GenAI Use] LLM Response End
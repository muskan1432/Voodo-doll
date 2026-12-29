import { useRef, useState } from 'react'
import api from '../services/api'

export default function Chatbot() {
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState('')
  const [messages, setMessages] = useState([{ text: 'Hi! Ask me anything about HR or using Voodo.', who: 'bot' }])
  const [sending, setSending] = useState(false)
  const listRef = useRef(null)

  async function submit(event) {
    event.preventDefault()
    const text = message.trim()
    if (!text || sending) return
    setMessages((current) => [...current, { text, who: 'user' }, { text: 'Typing...', who: 'bot', pending: true }])
    setMessage('')
    setSending(true)
    try {
      const { data } = await api.post('/chat', { message: text })
      setMessages((current) => [...current.filter((item) => !item.pending), { text: data.reply, who: 'bot' }])
    } catch {
      setMessages((current) => [...current.filter((item) => !item.pending), { text: 'Something went wrong. Please try again.', who: 'bot' }])
    } finally {
      setSending(false)
      requestAnimationFrame(() => { if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight })
    }
  }

  return <>
    <button type="button" id="chat-toggle" onClick={() => setOpen((value) => !value)}>💬</button>
    <div id="chat-box" hidden={!open}>
      <div id="chat-header">Voodo Assistant</div>
      <div id="chat-messages" ref={listRef}>
        {messages.map((item, index) => <div className={`chat-msg ${item.who}`} key={index}>{item.text}</div>)}
      </div>
      <form id="chat-form" onSubmit={submit}>
        <input id="chat-input" maxLength="500" placeholder="Type a question" autoComplete="off" required value={message} onChange={(event) => setMessage(event.target.value)} />
        <button id="chat-send" disabled={sending}>Send</button>
      </form>
    </div>
  </>
}

import { useEffect, useRef, useState } from 'react';
import api from '../services/api';
import { getErrorMessage } from '../utils/helpers';

const WELCOME = {
  role: 'bot',
  text: 'Salut ! Je suis HackBot 🤖. Je connais les hackathons et les équipes du club. Pose-moi ta question !'
};

// Questions proposées au début de la discussion
const SUGGESTIONS = [
  'Quels hackathons arrivent bientôt ?',
  'Quelle équipe me conviendrait ?',
  'À quels hackathons suis-je inscrit(e) ?'
];

// Assistant de discussion flottant (bulle en bas à droite), relié à Gemini via le backend
export default function HackBot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  // Défilement automatique vers le dernier message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading, open]);

  const send = async (text) => {
    const question = text.trim();
    if (!question || loading) return;

    // L'historique envoyé au serveur : les messages précédents (sans le message d'accueil)
    const history = messages
      .slice(1)
      .filter((m) => !m.error)
      .slice(-6)
      .map(({ role, text: content }) => ({ role, text: content }));
    setMessages((prev) => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/ai/chat', { message: question, history });
      setMessages((prev) => [...prev, { role: 'bot', text: res.data.answer, demo: res.data.demo }]);
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'bot', text: `⚠️ ${getErrorMessage(err)}`, error: true }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    send(input);
  };

  return (
    <>
      {open && (
        <section className="hackbot glass" aria-label="Assistant HackBot">
          <header className="hackbot-head">
            <span className="hackbot-avatar">🤖</span>
            <div>
              <strong>HackBot</strong>
              <span className="small muted"> · assistant IA Gemini</span>
            </div>
            <button type="button" className="toast-close" onClick={() => setOpen(false)} aria-label="Fermer">
              ×
            </button>
          </header>

          <div className="hackbot-messages">
            {messages.map((m, index) => (
              <div key={index} className={`msg msg-${m.role}${m.error ? ' msg-error' : ''}`}>
                {m.text}
                {m.demo && <span className="small muted"> (démo)</span>}
              </div>
            ))}
            {loading && (
              <div className="msg msg-bot typing" aria-label="HackBot écrit">
                <span />
                <span />
                <span />
              </div>
            )}
            {messages.length === 1 && !loading && (
              <div className="hackbot-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className="chip" onClick={() => send(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <form className="hackbot-form" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Écris ta question..."
              maxLength={500}
              aria-label="Message pour HackBot"
            />
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading || !input.trim()}>
              ➤
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className={open ? 'hackbot-fab open' : 'hackbot-fab'}
        onClick={() => setOpen(!open)}
        aria-label={open ? 'Fermer HackBot' : 'Ouvrir HackBot'}
        title="HackBot — assistant IA"
      >
        {open ? '×' : '🤖'}
      </button>
    </>
  );
}

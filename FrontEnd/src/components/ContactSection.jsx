import { useState } from 'react';
import { sendIdea } from '../services/contactApi.js';
import './ContactSection.css';

// Serviços que a pessoa pode marcar (opcional)
const SERVICES = ['Design Gráfico', 'Desenvolvimento Web', 'Videomaker', 'Marketing', 'Ainda não sei'];
const MIN_MESSAGE = 10;

/**
 * Seção "Vamos conversar".
 * Sem login: botão "Fale agora", que pede login ou cadastro (onRequestAuth).
 * Logado: o espaço para contar a ideia aparece direto, já com o nome da pessoa.
 */
function ContactSection({ loggedIn, user, onRequestAuth }) {
  const firstName = user?.name?.split(' ')[0];

  return (
    <section id="contato" className="section">
      <div className="container contact contact--split">
        {loggedIn ? (
          <>
            {/* Título em cima; o formulário embaixo, tudo à esquerda */}
            <div className="contact-intro">
              <h2>Tem um projeto em mente?</h2>
              <p className="lead">
                {firstName ? `${firstName}, conte` : 'Conte'} sua ideia para a gente. Responderemos o quanto antes.
              </p>
            </div>
            <IdeaForm email={user?.email} />
          </>
        ) : (
          <>
            <h2>Tem um projeto em mente?</h2>
            <p className="lead">Conte sua ideia e responderemos o quanto antes.</p>
            <button type="button" className="btn btn-primary contact-cta" onClick={onRequestAuth}>
              Fale agora
            </button>
          </>
        )}
      </div>
    </section>
  );
}

// Bloco para contar a ideia: serviços (opcional) + mensagem
function IdeaForm({ email }) {
  const [services, setServices] = useState([]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState('idle'); // 'idle' | 'sending' | 'sent'

  const toggleService = (s) => setServices((list) => (list.includes(s) ? list.filter((x) => x !== s) : [...list, s]));

  const submit = async (e) => {
    e.preventDefault();
    if (message.trim().length < MIN_MESSAGE) {
      setError(`Conte um pouco mais sobre a sua ideia (pelo menos ${MIN_MESSAGE} caracteres).`);
      return;
    }
    setError('');
    setStatus('sending');
    try {
      await sendIdea({ services, message: message.trim() });
      setStatus('sent');
    } catch (err) {
      setError(err.fieldErrors?.message || err.message);
      setStatus('idle');
    }
  };

  if (status === 'sent') {
    return (
      <div className="idea idea--sent" role="status">
        <span className="idea-check" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h3 className="idea-title">Recebemos sua ideia!</h3>
        <p className="idea-text">
          Vamos ler com carinho e responder {email ? `no seu e-mail (${email})` : 'pelo seu e-mail'} em breve.
        </p>
        <button
          type="button"
          className="btn btn-outline idea-again"
          onClick={() => {
            setMessage('');
            setServices([]);
            setStatus('idle');
          }}
        >
          Enviar outra ideia
        </button>
      </div>
    );
  }

  return (
    <form className="idea" onSubmit={submit} noValidate>
      <fieldset className="idea-services">
        <div className="idea-chips">
          {SERVICES.map((s) => (
            <button
              key={s}
              type="button"
              className={`idea-chip${services.includes(s) ? ' is-on' : ''}`}
              aria-pressed={services.includes(s)}
              onClick={() => toggleService(s)}
            >
              {s}
            </button>
          ))}
        </div>
      </fieldset>

      
      <textarea
        id="contato-ideia"
        className="idea-message"
        rows={6}
        value={message}
        onChange={(e) => {
          setMessage(e.target.value);
          if (error) setError('');
        }}
        placeholder="Conte o que você imagina: o que precisa, para quem é, prazos, referências…"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'contato-erro' : undefined}
      />

      {error && (
        <p id="contato-erro" className="idea-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="btn btn-primary idea-submit" disabled={status === 'sending'}>
        {status === 'sending' ? 'Enviando…' : 'Enviar ideia'}
      </button>
    </form>
  );
}

export default ContactSection;

import { useEffect, useMemo, useRef } from 'react';
import { useReveal } from '../hooks/useReveal.js';
import { paragraphs, useSiteContent, useTeam } from '../services/siteApi.js';
import teamMembers from '../data/teamMembers.js';
import { extrasFor } from '../data/teamExtras.js';
import AdminEdit from './AdminEdit.jsx';
import TeamOrbit from './TeamOrbit.jsx';
import './AboutSection.css';

// Velocidade da digitação (ms por letra) e espera antes de começar
const TYPE_SPEED = 24;
const TYPE_DELAY = 1500;

// Texto que se digita sozinho quando `start` vira true.
// O texto completo fica reservado (invisível) por baixo: a altura não muda durante a digitação.
function Typewriter({ text, start }) {
  const typedRef = useRef(null);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!start) return undefined;
    const typed = typedRef.current;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      typed.textContent = text;
      wrapRef.current.classList.add('is-done');
      return undefined;
    }
    let i = 0;
    let timer = setTimeout(function type() {
      i += 1;
      // escreve direto no DOM (sem re-renderizar o React a cada letra)
      typed.textContent = text.slice(0, i);
      if (i < text.length) {
        // pausa um pouco mais na pontuação, como quem digita de verdade
        const ch = text[i - 1];
        timer = setTimeout(type, '.,:'.includes(ch) ? TYPE_SPEED * 8 : TYPE_SPEED);
      } else {
        wrapRef.current.classList.add('is-done');
      }
    }, TYPE_DELAY);
    return () => clearTimeout(timer);
  }, [start, text]);

  return (
    <div ref={wrapRef} className="typewriter">
      {/* leitores de tela recebem a frase inteira de uma vez */}
      <p className="typewriter-ghost">{text}</p>
      <p className="typewriter-typed" aria-hidden="true">
        <span ref={typedRef} />
        <span className="typewriter-caret" />
      </p>
    </div>
  );
}

/**
 * Seção "Sobre nós": apresentação e "O que fazemos" (surgem
 * devagar ao rolar até eles), "Quem está por trás da Zeon" (carrossel em órbita, TeamOrbit)
 * e, por último, embaixo, o manifesto da Zeon digitado letra por letra.
 */
function AboutSection() {
  const [introRef, introOn] = useReveal(0.3);
  const [doRef, doOn] = useReveal(0.3);
  const [teamRef, teamOn] = useReveal(0.25);
  const [quoteRef, quoteOn] = useReveal(0.4);
  // Textos editáveis pelo ADM (GET /api/content → about); os títulos ficam fixos
  const { about } = useSiteContent();
  const team = useTeam();
  // Integrantes publicados pelo ADM (GET /api/team); com menos de dois, ficam os padrões de src/data
  const people = useMemo(
    () =>
      team.length >= 2
        ? team.map((m) => ({
            id: m.id,
            name: m.name,
            role: m.role,
            description: m.description || '',
            photo: m.photoUrl || null,
            // só uma foto de fundo de verdade cobre a seção; o retrato do perfil aparece no tamanho real
            background: m.backgroundUrl || null,
            leftText: m.leftText || extrasFor(m.name).left || '',
            rightText: m.rightText || extrasFor(m.name).right || '',
          }))
        : teamMembers,
    [team],
  );

  return (
    <section id="sobre-nos" className="section section-alt about-us">
      <div className="container about-us-grid">
        <div className="about-us-text">
          <div ref={introRef} className={`about-us-block${introOn ? ' is-revealed' : ''}`}>
            <h2>Sobre nós</h2>
            <AdminEdit section="sobre" label="Editar textos" />
            {paragraphs(about.intro).map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>

          <div ref={doRef} className={`about-us-block about-us-block--late${doOn ? ' is-revealed' : ''}`}>
            <h3>O que fazemos</h3>
            {paragraphs(about.whatWeDo).map((text, i) => (
              <p key={i}>{text}</p>
            ))}
          </div>
        </div>

      </div>

      {/* Quem está por trás da Zeon: carrossel em órbita, de ponta a ponta da tela */}
      <div ref={teamRef} className={`about-us-orbit${teamOn ? ' is-revealed' : ''}`}>
        <TeamOrbit
          people={people}
          edgeFade
          autoplay={10000}
          label="Quem está por trás da Zeon"
          actions={<AdminEdit section="equipe" label="Editar equipe" />}
        />
      </div>

      <div className="container about-us-grid">
        {/* Manifesto: começa a digitar depois que os blocos da esquerda apareceram */}
        <blockquote ref={quoteRef} className={`about-us-quote${quoteOn && doOn ? ' is-on' : ''}`}>
          <span className="about-us-quote-mark" aria-hidden="true">
            “
          </span>
          <Typewriter text={about.manifesto} start={quoteOn && doOn} />
        </blockquote>
      </div>
    </section>
  );
}

export default AboutSection;

import { useRef, useState } from 'react';
import { uploadFile } from '../services/adminApi.js';
import { UPLOAD_RULES, checkFile } from './validate.js';

/**
 * Um campo do formulário do painel, desenhado conforme o `type` vindo de schemas.js.
 * value / onChange: o valor do campo | error: mensagem embaixo do campo
 */
function Field({ field, value, onChange, error, idPrefix }) {
  const id = `${idPrefix}-${field.name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  const describedBy = [field.hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;
  const common = { id, 'aria-invalid': Boolean(error), 'aria-describedby': describedBy };

  // Toggle tem um layout próprio (o texto fica ao lado do botão)
  if (field.type === 'toggle') {
    return (
      <div className="adm-field adm-field--toggle">
        <label className="adm-toggle" htmlFor={id}>
          <input {...common} type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} />
          <span className="adm-toggle-track" aria-hidden="true" />
          <span className="adm-toggle-text">{field.label}</span>
        </label>
        {field.hint && (
          <p id={hintId} className="adm-hint">
            {field.hint}
          </p>
        )}
      </div>
    );
  }

  const counter =
    (field.type === 'text' || field.type === 'textarea') && field.max ? (
      <span className={`adm-counter${(value || '').length > field.max ? ' is-over' : ''}`}>
        {(value || '').length}/{field.max}
      </span>
    ) : null;

  return (
    <div className={`adm-field adm-field--${field.type}`}>
      <div className="adm-label-row">
        <label className="adm-label" htmlFor={id}>
          {field.label}
          {!field.required && <span className="adm-optional"> (opcional)</span>}
        </label>
        {counter}
      </div>

      <FieldInput field={field} value={value} onChange={onChange} common={common} />

      {field.hint && (
        <p id={hintId} className="adm-hint">
          {field.hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="adm-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

function FieldInput({ field, value, onChange, common }) {
  switch (field.type) {
    case 'textarea':
      return (
        <textarea
          {...common}
          className="adm-input"
          rows={field.rows || 4}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'number':
      return (
        <input
          {...common}
          className="adm-input adm-input--short"
          type="number"
          inputMode="numeric"
          min={field.min}
          max={field.max}
          value={value ?? ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'duration':
      return (
        <input
          {...common}
          className="adm-input adm-input--short"
          inputMode="numeric"
          placeholder={field.placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'url':
      return (
        <input
          {...common}
          className="adm-input"
          type="url"
          placeholder={field.placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );

    case 'lines':
      return (
        <div className="adm-lines">
          {Array.from({ length: field.count }, (_, i) => (
            <input
              key={i}
              {...common}
              id={i === 0 ? common.id : `${common.id}-${i}`}
              className="adm-input"
              aria-label={`${field.label}: linha ${i + 1}`}
              maxLength={field.max * 2}
              value={(value || [])[i] || ''}
              onChange={(e) => {
                const next = [...(value || [])];
                while (next.length < field.count) next.push('');
                next[i] = e.target.value;
                onChange(next);
              }}
            />
          ))}
        </div>
      );

    case 'tags':
      return <TagsInput field={field} value={value || []} onChange={onChange} common={common} />;

    case 'colors':
      return <ColorsInput field={field} value={value || []} onChange={onChange} common={common} />;

    case 'image':
    case 'video':
      return <FileInput kind={field.type} field={field} value={value} onChange={onChange} common={common} />;

    case 'images':
      return <ImagesInput field={field} value={value || []} onChange={onChange} common={common} />;

    default:
      return (
        <input
          {...common}
          className="adm-input"
          placeholder={field.placeholder}
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
        />
      );
  }
}

// ----- Tags: digite e aperte Enter (ou vírgula) -----
function TagsInput({ field, value, onChange, common }) {
  const [draft, setDraft] = useState('');
  const full = value.length >= field.maxItems;

  const add = () => {
    const tag = draft.trim().replace(/,$/, '').trim();
    if (tag && !value.some((t) => t.toLowerCase() === tag.toLowerCase()) && !full) onChange([...value, tag]);
    setDraft('');
  };

  return (
    <div className="adm-tags">
      {value.map((tag) => (
        <span key={tag} className="adm-tag">
          {tag}
          <button type="button" aria-label={`Remover a tag ${tag}`} onClick={() => onChange(value.filter((t) => t !== tag))}>
            ×
          </button>
        </span>
      ))}
      {!full && (
        <input
          {...common}
          className="adm-tags-input"
          placeholder={value.length ? 'Mais uma…' : 'Ex.: Logotipo'}
          maxLength={field.maxEach}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              add();
            } else if (e.key === 'Backspace' && !draft && value.length) {
              onChange(value.slice(0, -1));
            }
          }}
          onBlur={add}
        />
      )}
    </div>
  );
}

// ----- Cores: seletor + código #RRGGBB -----
function ColorsInput({ field, value, onChange, common }) {
  const set = (i, color) => {
    const next = [...value];
    next[i] = color;
    onChange(next);
  };
  return (
    <div className="adm-colors">
      {Array.from({ length: field.count }, (_, i) => (
        <div key={i} className="adm-color">
          <input
            type="color"
            aria-label={`Cor ${i + 1}`}
            value={/^#[0-9a-fA-F]{6}$/.test(value[i] || '') ? value[i] : '#000000'}
            onChange={(e) => set(i, e.target.value)}
          />
          <input
            {...common}
            id={i === 0 ? common.id : `${common.id}-${i}`}
            className="adm-input adm-input--hex"
            aria-label={`Código da cor ${i + 1}`}
            maxLength={7}
            value={value[i] || ''}
            onChange={(e) => set(i, e.target.value)}
          />
        </div>
      ))}
      {/* prévia: o degradê usado na arte provisória do site */}
      <span
        className="adm-color-preview"
        aria-hidden="true"
        style={{ background: `linear-gradient(135deg, ${value[0] || '#000'}, ${value[1] || '#000'})` }}
      />
    </div>
  );
}

// Envia o arquivo e cuida do "enviando…" e dos erros
function useUpload(kind) {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState(null);

  const send = async (file) => {
    const local = checkFile(file, kind);
    if (local) {
      setProblem(local);
      return null;
    }
    setProblem(null);
    setBusy(true);
    try {
      const result = await uploadFile(file);
      return result.url;
    } catch (err) {
      setProblem(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  return { busy, problem, send };
}

// ----- Uma imagem ou um vídeo -----
function FileInput({ kind, field, value, onChange, common }) {
  const inputRef = useRef(null);
  const { busy, problem, send } = useUpload(kind);
  const [dragging, setDragging] = useState(false);

  const pick = async (file) => {
    if (!file) return;
    const url = await send(file);
    if (url) onChange(url);
  };

  return (
    <div
      className={`adm-file${dragging ? ' is-dragging' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        pick(e.dataTransfer.files[0]);
      }}
    >
      <div className="adm-file-preview" style={{ aspectRatio: field.aspect }}>
        {value ? (
          kind === 'video' ? (
            <video src={value} muted loop playsInline controls preload="metadata" />
          ) : (
            <img src={value} alt="" />
          )
        ) : (
          <span className="adm-file-empty">{kind === 'video' ? 'Nenhum vídeo' : 'Nenhuma imagem'}</span>
        )}
        {busy && <span className="adm-file-busy">Enviando…</span>}
      </div>

      <div className="adm-file-actions">
        <input
          {...common}
          ref={inputRef}
          type="file"
          className="adm-visually-hidden"
          accept={UPLOAD_RULES[kind].types.join(',')}
          onChange={(e) => {
            pick(e.target.files[0]);
            e.target.value = '';
          }}
        />
        <button type="button" className="adm-btn adm-btn--ghost" disabled={busy} onClick={() => inputRef.current.click()}>
          {value ? 'Trocar' : kind === 'video' ? 'Enviar vídeo' : 'Enviar imagem'}
        </button>
        {value && !field.required && (
          <button type="button" className="adm-btn adm-btn--text" disabled={busy} onClick={() => onChange(null)}>
            Remover
          </button>
        )}
        <span className="adm-file-drop">ou arraste o arquivo para cá</span>
      </div>
      {problem && (
        <p className="adm-error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

// ----- Várias imagens (capturas de tela) -----
function ImagesInput({ field, value, onChange, common }) {
  const inputRef = useRef(null);
  const { busy, problem, send } = useUpload('image');
  const full = value.length >= field.maxItems;

  const pickMany = async (files) => {
    const room = field.maxItems - value.length;
    const urls = [];
    for (const file of Array.from(files).slice(0, room)) {
      const url = await send(file);
      if (url) urls.push(url);
    }
    if (urls.length) onChange([...value, ...urls]);
  };

  const move = (i, delta) => {
    const next = [...value];
    [next[i], next[i + delta]] = [next[i + delta], next[i]];
    onChange(next);
  };

  return (
    <div className="adm-images">
      {value.length > 0 && (
        <ol className="adm-images-grid">
          {value.map((url, i) => (
            <li key={url} className="adm-images-item">
              <img src={url} alt={`Captura ${i + 1}`} style={{ aspectRatio: field.aspect }} />
              <div className="adm-images-tools">
                <button type="button" aria-label="Mover para a esquerda" disabled={i === 0} onClick={() => move(i, -1)}>
                  ←
                </button>
                <button
                  type="button"
                  aria-label="Mover para a direita"
                  disabled={i === value.length - 1}
                  onClick={() => move(i, 1)}
                >
                  →
                </button>
                <button type="button" aria-label={`Remover captura ${i + 1}`} onClick={() => onChange(value.filter((u) => u !== url))}>
                  ×
                </button>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div className="adm-file-actions">
        <input
          {...common}
          ref={inputRef}
          type="file"
          multiple
          className="adm-visually-hidden"
          accept={UPLOAD_RULES.image.types.join(',')}
          onChange={(e) => {
            pickMany(e.target.files);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          className="adm-btn adm-btn--ghost"
          disabled={busy || full}
          onClick={() => inputRef.current.click()}
        >
          {busy ? 'Enviando…' : 'Adicionar imagens'}
        </button>
        <span className="adm-file-drop">
          {value.length}/{field.maxItems}
        </span>
      </div>
      {problem && (
        <p className="adm-error" role="alert">
          {problem}
        </p>
      )}
    </div>
  );
}

export default Field;

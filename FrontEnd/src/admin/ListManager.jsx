import { useCallback, useEffect, useState } from 'react';
import ItemForm from './ItemForm.jsx';
import { LoadError } from './ContentEditor.jsx';
import { createItem, deleteItem, listItems, reorderItems, updateItem } from '../services/adminApi.js';
import { useAdmin } from './AdminContext.js';

// Só os campos do formulário (sem id, order, createdAt…), no formato que o PUT espera
function pickFields(screen, item) {
  return Object.fromEntries(screen.fields.map((f) => [f.name, item[f.name] ?? screen.blank[f.name]]));
}

/**
 * Tela de uma lista: Equipe ou uma categoria do portfólio.
 * Mostra os itens na ordem do site; cada um pode ser editado, publicado, movido ou apagado.
 */
function ListManager({ screen }) {
  const { notify, reportAuthError, canLeave } = useAdmin();
  const closeEditor = () => {
    if (canLeave()) setEditing(undefined);
  };
  const [items, setItems] = useState(null);
  const [loadError, setLoadError] = useState(null);
  // undefined = vendo a lista | null = criando um novo | objeto = editando esse item
  const [editing, setEditing] = useState(undefined);
  const [confirmingId, setConfirmingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(() => {
    setLoadError(null);
    listItems(screen.collection)
      .then(setItems)
      .catch((err) => {
        if (!reportAuthError(err)) setLoadError(err.message);
      });
  }, [screen.collection, reportAuthError]);

  useEffect(() => {
    setItems(null);
    setEditing(undefined);
    load();
  }, [load]);

  // Ações rápidas da lista: se falharem, avisa e recarrega do servidor
  const run = async (id, action, success) => {
    setBusyId(id);
    try {
      await action();
      if (success) notify(success);
    } catch (err) {
      if (!reportAuthError(err)) notify(err.message || 'Não foi possível concluir.', 'error');
      load();
    } finally {
      setBusyId(null);
    }
  };

  const move = (index, delta) => {
    const next = [...items];
    [next[index], next[index + delta]] = [next[index + delta], next[index]];
    setItems(next); // muda na tela na hora; o servidor confirma em seguida
    run(next[index + delta].id, () => reorderItems(screen.collection, next.map((i) => i.id)));
  };

  const togglePublished = (item) =>
    run(
      item.id,
      async () => {
        const saved = await updateItem(screen.collection, item.id, {
          ...pickFields(screen, item),
          published: !item.published,
        });
        setItems((list) => list.map((i) => (i.id === saved.id ? saved : i)));
      },
      item.published ? 'Agora é rascunho: saiu do site.' : 'Publicado no site.',
    );

  const remove = (item) =>
    run(
      item.id,
      async () => {
        await deleteItem(screen.collection, item.id);
        setItems((list) => list.filter((i) => i.id !== item.id));
        setConfirmingId(null);
      },
      `“${screen.titleOf(item)}” foi apagado.`,
    );

  if (loadError) return <LoadError message={loadError} onRetry={load} />;
  if (!items) return <p className="adm-loading">Carregando…</p>;

  // ----- Formulário (novo ou edição) -----
  if (editing !== undefined) {
    const isNew = editing === null;
    return (
      <div className="adm-editor">
        <button type="button" className="adm-back" onClick={closeEditor}>
          ← Voltar para a lista
        </button>
        <h2 className="adm-editor-title">
          {isNew ? `Novo ${screen.itemName}` : `Editar “${screen.titleOf(editing)}”`}
        </h2>
        <ItemForm
          fields={screen.fields}
          initial={isNew ? screen.blank : pickFields(screen, editing)}
          idPrefix={`${screen.id}-form`}
          submitLabel={isNew ? `Adicionar ${screen.itemName}` : 'Salvar alterações'}
          onCancel={closeEditor}
          onSubmit={async (values) => {
            if (isNew) {
              const created = await createItem(screen.collection, values);
              setItems((list) => [...list, created]);
              notify(created.published ? 'Adicionado e publicado no site.' : 'Adicionado como rascunho.');
            } else {
              const saved = await updateItem(screen.collection, editing.id, values);
              setItems((list) => list.map((i) => (i.id === saved.id ? saved : i)));
              notify('Alterações salvas.');
            }
            setEditing(undefined);
          }}
        />
      </div>
    );
  }

  // ----- Lista -----
  const publishedCount = items.filter((i) => i.published).length;

  return (
    <div className="adm-list-screen">
      <div className="adm-list-head">
        <p className="adm-count">
          {items.length === 0
            ? screen.emptyText
            : `${items.length} no total · ${publishedCount} ${publishedCount === 1 ? 'publicado' : 'publicados'}`}
        </p>
        <button type="button" className="adm-btn adm-btn--solid" onClick={() => setEditing(null)}>
          + {screen.addLabel}
        </button>
      </div>

      {items.length > 0 && (
        <ol className="adm-list">
          {items.map((item, index) => {
            const busy = busyId === item.id;
            return (
              <li key={item.id} className={`adm-row${item.published ? '' : ' is-draft'}`} aria-busy={busy}>
                <Thumb {...screen.thumbOf(item)} />

                <div className="adm-row-text">
                  <span className="adm-row-title">{screen.titleOf(item)}</span>
                  <span className="adm-row-sub">{screen.subtitleOf(item)}</span>
                </div>

                <span className={`adm-status${item.published ? ' is-on' : ''}`}>
                  {item.published ? 'Publicado' : 'Rascunho'}
                </span>

                {confirmingId === item.id ? (
                  <div className="adm-row-actions adm-confirm" role="group" aria-label="Confirmar exclusão">
                    <span>Apagar de vez?</span>
                    <button type="button" className="adm-btn adm-btn--danger" disabled={busy} onClick={() => remove(item)}>
                      Apagar
                    </button>
                    <button type="button" className="adm-btn adm-btn--text" onClick={() => setConfirmingId(null)}>
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <div className="adm-row-actions">
                    <div className="adm-move">
                      <button
                        type="button"
                        aria-label={`Subir “${screen.titleOf(item)}”`}
                        title="Subir"
                        disabled={index === 0 || busy}
                        onClick={() => move(index, -1)}
                      >
                        <Chevron up />
                      </button>
                      <button
                        type="button"
                        aria-label={`Descer “${screen.titleOf(item)}”`}
                        title="Descer"
                        disabled={index === items.length - 1 || busy}
                        onClick={() => move(index, 1)}
                      >
                        <Chevron />
                      </button>
                    </div>
                    <button type="button" className="adm-btn adm-btn--text" disabled={busy} onClick={() => togglePublished(item)}>
                      {item.published ? 'Despublicar' : 'Publicar'}
                    </button>
                    <button type="button" className="adm-btn adm-btn--ghost" disabled={busy} onClick={() => setEditing(item)}>
                      Editar
                    </button>
                    <button
                      type="button"
                      className="adm-btn adm-btn--text adm-btn--danger-text"
                      disabled={busy}
                      onClick={() => setConfirmingId(item.id)}
                    >
                      Apagar
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

// Setinha para subir/descer (desenhada, para não virar emoji em alguns sistemas)
function Chevron({ up }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"} />
    </svg>
  );
}

// Miniatura: a imagem, ou a arte provisória do Design (degradê + inicial), ou um espaço vazio
function Thumb({ src, aspect, palette, initial }) {
  if (src) return <img className="adm-thumb" src={src} alt="" style={{ aspectRatio: aspect }} loading="lazy" />;
  if (palette)
    return (
      <span
        className="adm-thumb adm-thumb--art"
        style={{ aspectRatio: aspect, background: `linear-gradient(135deg, ${palette[0]}, ${palette[1]})` }}
        aria-hidden="true"
      >
        {initial}
      </span>
    );
  return <span className="adm-thumb adm-thumb--empty" style={{ aspectRatio: aspect }} aria-hidden="true" />;
}

export default ListManager;

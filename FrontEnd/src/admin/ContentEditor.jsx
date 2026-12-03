import { useCallback, useEffect, useState } from 'react';
import ItemForm from './ItemForm.jsx';
import { getContent, saveContent } from '../services/adminApi.js';
import { useAdmin } from './AdminContext.js';

/**
 * Tela de um bloco de textos do site (Início, Hero ou Sobre nós).
 * Lê tudo em GET /api/content e salva só o próprio bloco em PUT /api/admin/content/{section}.
 */
function ContentEditor({ screen }) {
  const { notify, reportAuthError } = useAdmin();
  const [data, setData] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const load = useCallback(() => {
    setLoadError(null);
    getContent()
      .then((content) => setData(content[screen.section]))
      .catch((err) => {
        if (!reportAuthError(err)) setLoadError(err.message);
      });
  }, [screen.section, reportAuthError]);

  useEffect(() => {
    setData(null);
    load();
  }, [load]);

  if (loadError) return <LoadError message={loadError} onRetry={load} />;
  if (!data) return <p className="adm-loading">Carregando…</p>;

  return (
    <ItemForm
      fields={screen.fields}
      initial={data}
      idPrefix={screen.id}
      note={screen.note}
      submitLabel="Salvar alterações"
      onSubmit={async (values) => {
        const saved = await saveContent(screen.section, values);
        setData(saved);
        notify('Alterações salvas.');
      }}
    />
  );
}

export function LoadError({ message, onRetry }) {
  return (
    <div className="adm-empty" role="alert">
      <p>Não foi possível carregar: {message}</p>
      <button type="button" className="adm-btn adm-btn--ghost" onClick={onRetry}>
        Tentar de novo
      </button>
    </div>
  );
}

export default ContentEditor;

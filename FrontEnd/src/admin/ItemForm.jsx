import { useEffect, useMemo, useRef, useState } from 'react';
import Field from './Field.jsx';
import { clean, validate } from './validate.js';
import { useAdmin } from './AdminContext.js';

/**
 * Formulário montado a partir da lista de campos (schemas.js).
 * onSubmit(valores limpos) → Promise. Se der erro, as mensagens do servidor aparecem em cada campo.
 */
function ItemForm({ fields, initial, onSubmit, onCancel, submitLabel = 'Salvar', idPrefix, note }) {
  const { reportAuthError, setDirty } = useAdmin();
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [saving, setSaving] = useState(false);
  const formRef = useRef(null);

  // Começou do zero quando o item muda (ex.: depois de salvar, o servidor devolve a versão nova)
  useEffect(() => {
    setValues(initial);
    setErrors({});
    setFormError(null);
  }, [initial]);

  const dirty = useMemo(() => JSON.stringify(values) !== JSON.stringify(initial), [values, initial]);
  useEffect(() => {
    setDirty(dirty);
    return () => setDirty(false);
  }, [dirty, setDirty]);

  const change = (name, value) => {
    setValues((v) => ({ ...v, [name]: value }));
    // o erro do campo some assim que a pessoa mexe nele
    if (errors[name]) setErrors(({ [name]: _, ...rest }) => rest);
  };

  const focusFirstError = (errs) => {
    const first = fields.find((f) => errs[f.name]);
    if (first) formRef.current?.querySelector(`#${idPrefix}-${first.name}`)?.focus();
  };

  const submit = async (e) => {
    e.preventDefault();
    const errs = validate(fields, values);
    setErrors(errs);
    setFormError(null);
    if (Object.keys(errs).length) {
      setFormError('Confira os campos destacados.');
      focusFirstError(errs);
      return;
    }
    setSaving(true);
    try {
      await onSubmit(clean(fields, values));
    } catch (err) {
      if (reportAuthError(err)) return;
      setErrors(err.fieldErrors || {});
      setFormError(err.message || 'Não foi possível salvar.');
      focusFirstError(err.fieldErrors || {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <form ref={formRef} className="adm-form" onSubmit={submit} noValidate>
      {note && <p className="adm-form-note">{note}</p>}

      {fields.map((field) => (
        <Field
          key={field.name}
          field={field}
          idPrefix={idPrefix}
          value={values[field.name]}
          error={errors[field.name]}
          onChange={(value) => change(field.name, value)}
        />
      ))}

      <div className="adm-form-bar">
        {formError && (
          <p className="adm-error adm-form-error" role="alert">
            {formError}
          </p>
        )}
        <div className="adm-form-buttons">
          {onCancel && (
            <button type="button" className="adm-btn adm-btn--ghost" onClick={onCancel} disabled={saving}>
              Cancelar
            </button>
          )}
          {!onCancel && dirty && (
            <button type="button" className="adm-btn adm-btn--ghost" onClick={() => setValues(initial)} disabled={saving}>
              Desfazer alterações
            </button>
          )}
          <button type="submit" className="adm-btn adm-btn--solid" disabled={saving || (!dirty && !onCancel)}>
            {saving ? 'Salvando…' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

export default ItemForm;

// Confere os campos de um formulário do painel com as regras de schemas.js.
// O back end confere de novo (nunca confie só nesta checagem).
// Devolve { campo: "mensagem" } — vazio quando está tudo certo.

const HEX_RE = /^#[0-9a-fA-F]{6}$/;
const DURATION_RE = /^\d{1,2}:[0-5]\d$/;

// Tipos e tamanhos aceitos no envio de arquivos (iguais aos do contrato)
export const UPLOAD_RULES = {
  image: { types: ['image/jpeg', 'image/png', 'image/webp'], maxMB: 5, label: 'JPG, PNG ou WebP' },
  video: { types: ['video/mp4', 'video/webm'], maxMB: 50, label: 'MP4 ou WebM' },
};

// Erro do arquivo antes de enviar, ou null
export function checkFile(file, kind) {
  const rule = UPLOAD_RULES[kind];
  if (!rule.types.includes(file.type)) return `Formato não aceito. Use ${rule.label}.`;
  if (file.size > rule.maxMB * 1024 * 1024) return `Arquivo grande demais. O limite é ${rule.maxMB} MB.`;
  return null;
}

function isEmpty(value) {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

function checkField(field, value) {
  const { type, required, max, min } = field;

  if (isEmpty(value)) {
    if (!required) return null;
    if (type === 'image') return 'Envie uma imagem.';
    if (type === 'video') return 'Envie um vídeo.';
    return 'Preencha este campo.';
  }

  switch (type) {
    case 'text':
    case 'textarea':
      if (max && value.trim().length > max) return `Use no máximo ${max} caracteres.`;
      return null;

    case 'number': {
      const n = Number(value);
      if (!Number.isInteger(n)) return 'Use um número inteiro.';
      if ((min !== undefined && n < min) || (max !== undefined && n > max)) return `Use um ano entre ${min} e ${max}.`;
      return null;
    }

    case 'url':
      if (!/^https:\/\/\S+\.\S+/.test(value.trim())) return 'Use um endereço completo, começando com https://';
      return null;

    case 'duration':
      if (!DURATION_RE.test(value.trim())) return 'Use minutos:segundos, por exemplo 1:42.';
      return null;

    case 'tags':
      if (value.length > field.maxItems) return `Use no máximo ${field.maxItems} tags.`;
      if (value.some((t) => t.length > field.maxEach)) return `Cada tag pode ter até ${field.maxEach} caracteres.`;
      return null;

    case 'colors':
      if (value.length !== field.count || value.some((c) => !HEX_RE.test(c)))
        return `Escolha ${field.count} cores no formato #RRGGBB.`;
      return null;

    case 'lines':
      if (value.length !== field.count || value.some((l) => !l || !l.trim())) return 'Preencha as duas linhas.';
      if (value.some((l) => l.trim().length > max)) return `Cada linha pode ter até ${max} caracteres.`;
      return null;

    case 'images':
      if (value.length > field.maxItems) return `Use no máximo ${field.maxItems} imagens.`;
      return null;

    default:
      return null;
  }
}

export function validate(fields, values) {
  const errors = {};
  for (const field of fields) {
    const message = checkField(field, values[field.name]);
    if (message) errors[field.name] = message;
  }
  return errors;
}

// Limpa os valores antes de enviar: tira espaços das pontas e transforma "" em null onde o contrato pede
export function clean(fields, values) {
  const out = {};
  for (const field of fields) {
    let value = values[field.name];
    if (typeof value === 'string') value = value.trim();
    if (field.type === 'number' && value !== '' && value !== null) value = Number(value);
    if (field.type === 'lines' || field.type === 'tags') value = (value || []).map((v) => v.trim());
    if ((field.type === 'url' || field.type === 'image' || field.type === 'video') && !value) value = null;
    if (field.type === 'toggle') value = Boolean(value);
    out[field.name] = value;
  }
  return out;
}

export function normalizar(texto = '') {
  return String(texto)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}
export function postCorrespondeBusca(post, { termo = '', materia, serie, tipo } = {}) {
  if (materia && post.materia !== materia) return false;
  if (serie && post.serie !== serie) return false;

  const ehPdf = post.tipo === 'pdf';
  if (tipo === 'pdf' && !ehPdf) return false;
  if (tipo === 'imagem' && ehPdf) return false;

  const palavras = normalizar(termo).split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return true;

  const palavrasDoPost = normalizar(
    [post.descricao, post.materia, post.serie, post.username].join(' ')
  ).split(/[\s.,;:!?()\-/]+/);

  return palavras.every((p) => palavrasDoPost.some((w) => w.startsWith(p)));
}

export function montarPreferencias(historico = []) {
  const prefs = { materia: {}, serie: {} };
  historico.forEach((h) => {
    if (h.campo === 'materia' || h.campo === 'serie') {
      prefs[h.campo][h.valor] = (prefs[h.campo][h.valor] ?? 0) + 1;
    }
  });
  return prefs;
}
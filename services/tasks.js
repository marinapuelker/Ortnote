import AsyncStorage from '@react-native-async-storage/async-storage';

// Serviço simples de tarefas para ORTNOTE
// Armazena tarefas e comentários localmente via AsyncStorage.
// Formato: { id, titulo, descricao, data: 'AAAA-MM-DD', hora, cor, concluida,
//            comentarios: [{ id, texto, createdAt }], createdAt }

const TASKS_KEY = '@ortnote_tasks';

// Gerador simples de IDs
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

// Carrega todas as tarefas do AsyncStorage
export async function carregarTarefas() {
  try {
    const dados = await AsyncStorage.getItem(TASKS_KEY);
    return dados ? JSON.parse(dados) : [];
  } catch (e) {
    console.log('Erro ao carregar tarefas:', e.message);
    return [];
  }
}

// Salva todas as tarefas no AsyncStorage
async function salvarTarefasNoStorage(tarefas) {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tarefas));
  } catch (e) {
    console.log('Erro ao salvar tarefas:', e.message);
  }
}

// Casca de tarefa padrão
function tarefaPadrao({ id, titulo, descricao, data, hora, cor, concluida, createdAt }) {
  return {
    id: id || gerarId(),
    titulo: titulo || '',
    descricao: descricao || '',
    data: data || '',
    hora: hora || '',
    cor: cor || '#9e2ad3',
    concluida: Boolean(concluida),
    comentarios: [],
    createdAt: createdAt || new Date().toISOString(),
  };
}

// Salva uma tarefa (cria ou atualiza)
export async function salvarTarefa(tarefa) {
  const tarefas = await carregarTarefas();
  const temId = tarefa.id && tarefas.some(t => t.id === tarefa.id);

  if (temId) {
    const idx = tarefas.findIndex(t => t.id === tarefa.id);
    if (idx !== -1) {
      tarefas[idx] = { ...tarefas[idx], ...tarefa };
    }
  } else {
    const nova = tarefaPadrao(tarefa);
    tarefas.push(nova);
  }

  await salvarTarefasNoStorage(tarefas);
  return tarefa.id || tarefas[tarefas.length - 1].id;
}

// Remove uma tarefa
export async function excluirTarefa(id) {
  const tarefas = await carregarTarefas();
  const novasTarefas = tarefas.filter(t => t.id !== id);
  await salvarTarefasNoStorage(novasTarefas);
}

// Alterna o estado de conclusão
export async function alternarConclusao(id) {
  const tarefas = await carregarTarefas();
  const tarefa = tarefas.find(t => t.id === id);
  if (tarefa) {
    tarefa.concluida = !tarefa.concluida;
    await salvarTarefasNoStorage(tarefas);
  }
}

// Adiciona um comentário a uma tarefa
export async function adicionarComentario(tarefaId, texto) {
  const tarefas = await carregarTarefas();
  const tarefa = tarefas.find(t => t.id === tarefaId);
  if (tarefa) {
    const comentario = {
      id: gerarId(),
      texto: texto.trim(),
      createdAt: new Date().toISOString(),
    };
    tarefa.comentarios = [...(tarefa.comentarios || []), comentario];
    await salvarTarefasNoStorage(tarefas);
  }
}

// Remove um comentário
export async function removerComentario(tarefaId, comentarioId) {
  const tarefas = await carregarTarefas();
  const tarefa = tarefas.find(t => t.id === tarefaId);
  if (tarefa) {
    tarefa.comentarios = (tarefa.comentarios || []).filter(c => c.id !== comentarioId);
    await salvarTarefasNoStorage(tarefas);
  }
}

// Lista tarefas filtradas por data (opcional)
export async function tarefasPorData(data) {
  const tarefas = await carregarTarefas();
  return tarefas.filter(t => t.data === data);
}

// Obtém tarefa por ID
export async function obterTarefa(id) {
  const tarefas = await carregarTarefas();
  return tarefas.find(t => t.id === id);
}

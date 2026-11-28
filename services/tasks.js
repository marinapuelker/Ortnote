import AsyncStorage from '@react-native-async-storage/async-storage';
const TASKS_KEY = '@ortnote_tasks';


function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
}

export async function carregarTarefas() {
  try {
    const dados = await AsyncStorage.getItem(TASKS_KEY);
    return dados ? JSON.parse(dados) : [];
  } catch (e) {
    console.log('Erro ao carregar tarefas:', e.message);
    return [];
  }
}

async function salvarTarefasNoStorage(tarefas) {
  try {
    await AsyncStorage.setItem(TASKS_KEY, JSON.stringify(tarefas));
  } catch (e) {
    console.log('Erro ao salvar tarefas:', e.message);
  }
}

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

export async function excluirTarefa(id) {
  const tarefas = await carregarTarefas();
  const novasTarefas = tarefas.filter(t => t.id !== id);
  await salvarTarefasNoStorage(novasTarefas);
}

export async function alternarConclusao(id) {
  const tarefas = await carregarTarefas();
  const tarefa = tarefas.find(t => t.id === id);
  if (tarefa) {
    tarefa.concluida = !tarefa.concluida;
    await salvarTarefasNoStorage(tarefas);
  }
}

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

export async function removerComentario(tarefaId, comentarioId) {
  const tarefas = await carregarTarefas();
  const tarefa = tarefas.find(t => t.id === tarefaId);
  if (tarefa) {
    tarefa.comentarios = (tarefa.comentarios || []).filter(c => c.id !== comentarioId);
    await salvarTarefasNoStorage(tarefas);
  }
}

export async function tarefasPorData(data) {
  const tarefas = await carregarTarefas();
  return tarefas.filter(t => t.data === data);
}

export async function obterTarefa(id) {
  const tarefas = await carregarTarefas();
  return tarefas.find(t => t.id === id);
}

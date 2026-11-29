import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {View, Text, Pressable, TouchableOpacity, StyleSheet, TextInput, Modal, Alert, ScrollView, Platform} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { obterFeriadosDoAno } from '../services/holidays';
import { carregarTarefas, salvarTarefa, excluirTarefa, alternarConclusao } from '../services/tasks';
import { auth } from '../firebase';

const ROXO = '#9e2ad3';

const CORES = [
  { cor: '#9e2ad3', label: 'Roxo' },
  { cor: '#d81b60', label: 'Rosa' },
  { cor: '#f9a825', label: 'Laranja' },
  { cor: '#2e9e5b', label: 'Verde' },
  { cor: '#039be5', label: 'Azul' },
  { cor: '#e53935', label: 'Vermelho' },
];

const TIPOS = [
  { nome: 'Prova', cor: '#e53935' },
  { nome: 'Simulado', cor: '#f9a825' },
  { nome: 'Trabalho', cor: '#039be5' },
  { nome: 'Outro', cor: '#9e2ad3' },
];

const DIAS = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM'];
const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_LONGOS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

function mostrarAviso(titulo, mensagem) {
  if (Platform.OS === 'web') {
    window.alert(`${titulo}\n\n${mensagem}`);
  } else {
    Alert.alert(titulo, mensagem);
  }
}

function confirmarAcao(titulo, mensagem, aoConfirmar) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${titulo}\n\n${mensagem}`)) aoConfirmar();
  } else {
    Alert.alert(titulo, mensagem, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Excluir', style: 'destructive', onPress: aoConfirmar },
    ]);
  }
}

function hojeObj() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

function chave(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function inicioSemana(ref) {
  const d = new Date(ref);
  const off = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - off);
  d.setHours(0, 0, 0, 0);
  return d;
}

function diasDaSemana(inicio) {
  const arr = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    arr.push(d);
  }
  return arr;
}

function fmtDataLonga(ch) {
  const [, m, dia] = ch.split('-');
  return `${parseInt(dia, 10)} de ${MESES_LONGOS[parseInt(m, 10) - 1]}`;
}

function isoParaBR(iso) {
  if (!iso || iso.length < 10) return '';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function brParaISO(texto) {
  const num = (texto || '').replace(/[^0-9]/g, '');
  if (num.length !== 8) return null;
  const dia = parseInt(num.slice(0, 2), 10);
  const mes = parseInt(num.slice(2, 4), 10);
  const ano = parseInt(num.slice(4, 8), 10);
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31) return null;
  const dt = new Date(ano, mes - 1, dia);
  if (dt.getFullYear() !== ano || dt.getMonth() !== mes - 1 || dt.getDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function mascaraData(texto) {
  const n = (texto || '').replace(/[^0-9]/g, '').slice(0, 8);
  if (n.length <= 2) return n;
  if (n.length <= 4) return `${n.slice(0, 2)}/${n.slice(2)}`;
  return `${n.slice(0, 2)}/${n.slice(2, 4)}/${n.slice(4)}`;
}

function mascaraHora(texto) {
  const n = (texto || '').replace(/[^0-9]/g, '').slice(0, 4);
  if (n.length <= 2) return n;
  return `${n.slice(0, 2)}:${n.slice(2)}`;
}

function horaValida(texto) {
  const n = (texto || '').replace(/[^0-9]/g, '');
  if (n.length !== 4) return null;
  const h = parseInt(n.slice(0, 2), 10);
  const m = parseInt(n.slice(2, 4), 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function corFeriado(ev) {
  if (ev.categoria === 'nacional') return '#2e9e5b';
  if (ev.categoria === 'judaico') return '#3f51b5';
  return '#f9a825';
}

export default function HolidayCalendar() {
  const [semanaInicio, setSemanaInicio] = useState(() => inicioSemana(hojeObj()));
  const [diaSel, setDiaSel] = useState(() => chave(hojeObj()));
  const [feriados, setFeriados] = useState([]);
  const [tarefas, setTarefas] = useState([]);
  const [uid, setUid] = useState(auth.currentUser ? auth.currentUser.uid : null);

  const [modal, setModal] = useState(false);
  const [editId, setEditId] = useState(null);
  const [fData, setFData] = useState('');
  const [fHora, setFHora] = useState('');
  const [fTitulo, setFTitulo] = useState('');
  const [fDesc, setFDesc] = useState('');
  const [fCor, setFCor] = useState(CORES[0].cor);
  const [fTipo, setFTipo] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const unsub = auth.onAuthStateChanged((u) => setUid(u ? u.uid : null));
    return () => unsub && unsub();
  }, []);

  const anoIni = semanaInicio.getFullYear();
  const anoFim = useMemo(() => {
    const f = new Date(semanaInicio);
    f.setDate(f.getDate() + 6);
    return f.getFullYear();
  }, [semanaInicio]);

  useEffect(() => {
    let vivo = true;
    const anos = anoIni === anoFim ? [anoIni] : [anoIni, anoFim];
    Promise.all(
      anos.map((a) =>
        obterFeriadosDoAno(a)
          .then((res) => (res && res.eventos) || [])
          .catch(() => [])
      )
    ).then((listas) => {
      if (vivo) setFeriados(listas.flat());
    });
    return () => {
      vivo = false;
    };
  }, [anoIni, anoFim]);

  const recarregar = useCallback(async () => {
    if (!uid) {
      setTarefas([]);
      return;
    }
    try {
      const lista = await carregarTarefas();
      setTarefas(Array.isArray(lista) ? lista : []);
    } catch (e) {
      console.log('Erro ao carregar tarefas:', e.code, e.message);
    }
  }, [uid]);

  useEffect(() => {
    recarregar();
  }, [recarregar]);

  const dias = useMemo(() => diasDaSemana(semanaInicio), [semanaInicio]);

  const mapa = useMemo(() => {
    const m = {};
    for (const ev of feriados) {
      if (!ev.data) continue;
      if (!m[ev.data]) m[ev.data] = [];
      m[ev.data].push({ tipo: 'feriado', nome: ev.nome, cor: corFeriado(ev), key: `f-${ev.data}-${ev.nome}` });
    }
    for (const t of tarefas) {
      if (!t.data) continue;
      if (!m[t.data]) m[t.data] = [];
      m[t.data].push({ tipo: 'tarefa', ref: t, cor: t.cor || ROXO, key: `t-${t.id}` });
    }
    for (const k of Object.keys(m)) {
      m[k].sort((a, b) => {
        const ha = a.tipo === 'tarefa' ? a.ref.hora || '99:99' : '00:00';
        const hb = b.tipo === 'tarefa' ? b.ref.hora || '99:99' : '00:00';
        return ha.localeCompare(hb);
      });
    }
    return m;
  }, [feriados, tarefas]);

  const tituloSemana = useMemo(() => {
    const fim = new Date(semanaInicio);
    fim.setDate(semanaInicio.getDate() + 6);
    const mesmoMes = fim.getMonth() === semanaInicio.getMonth();
    if (mesmoMes) {
      return `${semanaInicio.getDate()}–${fim.getDate()} de ${MESES[semanaInicio.getMonth()]} ${semanaInicio.getFullYear()}`;
    }
    return `${semanaInicio.getDate()} ${MESES[semanaInicio.getMonth()]} – ${fim.getDate()} ${MESES[fim.getMonth()]} ${fim.getFullYear()}`;
  }, [semanaInicio]);

  function irSemana(delta) {
    const d = new Date(semanaInicio);
    d.setDate(d.getDate() + delta * 7);
    setSemanaInicio(inicioSemana(d));
  }

  function irHoje() {
    const h = hojeObj();
    setSemanaInicio(inicioSemana(h));
    setDiaSel(chave(h));
  }

  function abrirNovo(diaIso) {
    setEditId(null);
    setFData(mascaraData(isoParaBR(diaIso || diaSel)));
    setFHora('');
    setFTitulo('');
    setFDesc('');
    setFCor(CORES[0].cor);
    setFTipo(null);
    setModal(true);
  }

  function abrirEditar(t) {
    setEditId(t.id);
    setFData(mascaraData(isoParaBR(t.data)));
    setFHora(t.hora || '');
    setFTitulo(t.titulo || '');
    setFDesc(t.descricao || '');
    setFCor(t.cor || CORES[0].cor);
    setFTipo(null);
    setModal(true);
  }

  function fechar() {
    if (salvando) return;
    setModal(false);
    setEditId(null);
  }

  function escolherTipo(t) {
    setFTipo(t.nome);
    setFCor(t.cor);
    const atual = fTitulo.trim();
    if (!atual || TIPOS.some((x) => x.nome === atual)) {
      setFTitulo(t.nome === 'Outro' ? '' : t.nome);
    }
  }

  async function salvar() {
    const titulo = fTitulo.trim();
    if (!titulo) {
      mostrarAviso('Atenção', 'Dê um título para a tarefa (ex.: Prova de Matemática).');
      return;
    }
    const iso = brParaISO(fData);
    if (!iso) {
      mostrarAviso('Atenção', 'Informe uma data válida (DD/MM/AAAA).');
      return;
    }
    let hv = '';
    if (fHora.trim()) {
      hv = horaValida(fHora);
      if (!hv) {
        mostrarAviso('Atenção', 'Informe um horário válido (HH:MM) ou deixe em branco.');
        return;
      }
    }
    if (!uid) {
      mostrarAviso('Atenção', 'Você precisa estar logado para criar tarefas.');
      return;
    }
    setSalvando(true);
    try {
      if (editId) {
        const atual = tarefas.find((x) => x.id === editId);
        await salvarTarefa({
          id: editId,
          titulo,
          descricao: fDesc.trim(),
          data: iso,
          hora: hv,
          cor: fCor,
          concluida: atual ? Boolean(atual.concluida) : false,
        });
      } else {
        await salvarTarefa({
          titulo,
          descricao: fDesc.trim(),
          data: iso,
          hora: hv,
          cor: fCor,
          concluida: false,
        });
      }
      await recarregar();
      setDiaSel(iso);
      const dt = new Date(parseInt(iso.slice(0, 4), 10), parseInt(iso.slice(5, 7), 10) - 1, parseInt(iso.slice(8, 10), 10));
      setSemanaInicio(inicioSemana(dt));
      setModal(false);
      setEditId(null);
    } catch (e) {
      console.log('Erro ao salvar tarefa:', e.code, e.message);
      mostrarAviso('Erro', e.message || 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  }

  async function alternar(t) {
    setTarefas((prev) => prev.map((x) => (x.id === t.id ? { ...x, concluida: !x.concluida } : x)));
    try {
      await alternarConclusao(t.id);
    } catch (e) {
      mostrarAviso('Erro', e.message || 'Não foi possível atualizar.');
    }
    recarregar();
  }

  function excluir(t) {
    confirmarAcao('Excluir', `Remover "${t.titulo || 'tarefa'}"?`, async () => {
      try {
        await excluirTarefa(t.id);
      } catch (e) {
        mostrarAviso('Erro', e.message || 'Não foi possível excluir.');
      }
      recarregar();
    });
  }

  const chHoje = chave(hojeObj());

  const eventosSel = useMemo(() => {
    const lista = mapa[diaSel] || [];
    return [...lista].sort((a, b) => {
      if (a.tipo !== b.tipo) return a.tipo === 'tarefa' ? -1 : 1;
      return 0;
    });
  }, [mapa, diaSel]);

  return (
    <View style={styles.card}>
      <View style={styles.topo}>
        <View style={styles.topoLinha}>
          <View>
            <Text style={styles.titulo}>Semana</Text>
            <Text style={styles.sub}>{tituloSemana}</Text>
          </View>
          <View style={styles.topoBtns}>
            <Pressable onPress={() => irSemana(-1)} style={styles.nav}>
              <Ionicons name="chevron-back" size={20} color={ROXO} />
            </Pressable>
            <Pressable onPress={irHoje} style={styles.hoje}>
              <Text style={styles.hojeTxt}>Hoje</Text>
            </Pressable>
            <Pressable onPress={() => irSemana(1)} style={styles.nav}>
              <Ionicons name="chevron-forward" size={20} color={ROXO} />
            </Pressable>
          </View>
        </View>

        <View style={styles.faixaLabels}>
          {DIAS.map((nome) => (
            <Text key={nome} style={styles.diaSem}>{nome}</Text>
          ))}
        </View>
        <View style={styles.faixa}>
          {dias.map((d) => {
            const k = chave(d);
            const sel = k === diaSel;
            const eHoje = k === chHoje;
            const evs = mapa[k] || [];
            const pontos = evs.slice(0, 3);
            return (
              <Pressable
                key={k}
                onPress={() => setDiaSel(k)}
                onLongPress={() => abrirNovo(k)}
                style={[styles.cel, eHoje && styles.celHoje, sel && styles.celSel]}
              >
                <Text style={[styles.celNum, sel && styles.celNumSel]}>{d.getDate()}</Text>
                <View style={styles.pontos}>
                  {pontos.map((p) => (
                    <View key={p.key} style={[styles.ponto, { backgroundColor: p.cor }, sel && styles.pontoSel]} />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.divisor} />

      <Text style={styles.listaTitulo}>Tarefas — {fmtDataLonga(diaSel)}</Text>

      {eventosSel.length === 0 ? (
        <Text style={styles.vazioTxt}>Nada agendado para este dia.</Text>
      ) : (
        <View style={styles.lista}>
          {eventosSel.map((ev) => {
            if (ev.tipo === 'feriado') {
              return (
                <View key={ev.key} style={styles.item}>
                  <View style={styles.check}>
                    <View style={[styles.dot, { backgroundColor: ev.cor }]} />
                  </View>
                  <View style={styles.itemTxt}>
                    <Text style={styles.itemNome}>{ev.nome}</Text>
                    <Text style={styles.itemSub}>Feriado</Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: ev.cor + '22' }]}>
                    <Text style={[styles.badgeTxt, { color: ev.cor }]}>Feriado</Text>
                  </View>
                </View>
              );
            }
            const t = ev.ref;
            return (
              <View key={ev.key} style={styles.item}>
                <Pressable onPress={() => alternar(t)} style={styles.check}>
                  {t.concluida ? (
                    <Ionicons name="checkmark-circle" size={22} color="#2e9e5b" />
                  ) : (
                    <View style={[styles.checkOff, { borderColor: ev.cor }]} />
                  )}
                </Pressable>
                <View style={styles.itemTxt}>
                  <Text style={[styles.itemNome, t.concluida && styles.riscado]} numberOfLines={1}>{t.titulo || 'Tarefa'}</Text>
                  <Text style={styles.itemSub} numberOfLines={1}>{t.descricao || (t.concluida ? 'Concluído' : 'Pendente')}</Text>
                </View>
                {t.concluida ? (
                  <View style={[styles.badge, { backgroundColor: '#2e9e5b22' }]}>
                    <Text style={[styles.badgeTxt, { color: '#2e9e5b' }]}>Concluída</Text>
                  </View>
                ) : t.hora ? (
                  <View style={[styles.badge, { backgroundColor: ev.cor + '22' }]}>
                    <Text style={[styles.badgeTxt, { color: ev.cor }]}>{t.hora}</Text>
                  </View>
                ) : null}
                <TouchableOpacity onPress={() => abrirEditar(t)} style={styles.ico}>
                  <Ionicons name="pencil" size={16} color={ROXO} />
                </TouchableOpacity>
                <TouchableOpacity onPress={() => excluir(t)} style={styles.ico}>
                  <Ionicons name="trash-outline" size={16} color="#e53935" />
                </TouchableOpacity>
              </View>
            );
          })}
        </View>
      )}

      <Pressable onPress={() => abrirNovo(diaSel)} style={styles.addBloco}>
        <Ionicons name="add-circle-outline" size={26} color={ROXO} />
        <Text style={styles.addTitulo}>Adicionar tarefa</Text>
        <Text style={styles.addSub}>Crie provas, simulados e outras atividades para este dia.</Text>
      </Pressable>

      <Modal visible={modal} animationType="slide" transparent onRequestClose={fechar}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.sheetTit}>{editId ? 'Editar tarefa' : 'Nova tarefa'}</Text>
              <Text style={styles.sheetSub}>Prova, simulado ou qualquer outra atividade.</Text>

              <Text style={styles.lab}>Tipo</Text>
              <View style={styles.cores}>
                {TIPOS.map((t) => (
                  <Pressable key={t.nome} onPress={() => escolherTipo(t)} style={[styles.cor, fTipo === t.nome && styles.corSel]}>
                    <View style={[styles.corDot, { backgroundColor: t.cor }]} />
                    <Text style={styles.corTxt}>{t.nome}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.lab}>Título *</Text>
              <TextInput style={styles.inp} value={fTitulo} onChangeText={setFTitulo} placeholder="Ex.: Prova de Matemática" placeholderTextColor="#bbb" maxLength={120} />

              <Text style={styles.lab}>Data *</Text>
              <TextInput style={styles.inp} value={fData} onChangeText={(v) => setFData(mascaraData(v))} placeholder="DD/MM/AAAA" placeholderTextColor="#bbb" keyboardType="numeric" maxLength={10} />

              <Text style={styles.lab}>Horário (opcional)</Text>
              <TextInput style={styles.inp} value={fHora} onChangeText={(v) => setFHora(mascaraHora(v))} placeholder="HH:MM" placeholderTextColor="#bbb" keyboardType="numeric" maxLength={5} />

              <Text style={styles.lab}>Cor</Text>
              <View style={styles.cores}>
                {CORES.map((c) => (
                  <Pressable key={c.cor} onPress={() => setFCor(c.cor)} style={[styles.cor, fCor === c.cor && styles.corSel]}>
                    <View style={[styles.corDot, { backgroundColor: c.cor }]} />
                    <Text style={styles.corTxt}>{c.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text style={styles.lab}>Descrição (opcional)</Text>
              <TextInput style={[styles.inp, styles.multi]} value={fDesc} onChangeText={setFDesc} placeholder="Ex.: Revisar termodinâmica" placeholderTextColor="#bbb" multiline maxLength={300} />

              <View style={styles.btns}>
                <Pressable onPress={fechar} style={styles.cancel} disabled={salvando}>
                  <Text style={styles.cancelTxt}>Cancelar</Text>
                </Pressable>
                <Pressable onPress={salvar} style={styles.ok} disabled={salvando}>
                  <Text style={styles.okTxt}>{salvando ? 'Salvando...' : editId ? 'Salvar' : 'Criar'}</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#eadcf1',
    padding: 12,
    marginTop: 12,
  },
  topo: {
    backgroundColor: '#fbf5fe',
    borderRadius: 10,
    padding: 10,
  },
  topoLinha: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titulo: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2b1b33',
  },
  sub: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  topoBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  nav: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#f6e9fc',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hoje: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eadcf1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hojeTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: ROXO,
  },

  faixaLabels: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 6,
  },
  diaSem: {
    flex: 1,
    textAlign: 'center',
    fontSize: 10,
    color: '#888',
    fontWeight: '700',
  },
  faixa: {
    flexDirection: 'row',
    marginTop: 6,
    gap: 6,
  },
  cel: {
    flex: 1,
    height: 52,
    borderRadius: 10,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#eadcf1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  celHoje: {
    borderColor: ROXO,
    borderWidth: 2,
  },
  celSel: {
    backgroundColor: ROXO,
    borderColor: ROXO,
  },
  celNum: {
    fontSize: 15,
    fontWeight: '700',
    color: '#2b1b33',
  },
  celNumSel: {
    color: '#fff',
  },
  pontos: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    height: 8,
  },
  ponto: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
  },
  pontoSel: {
    borderWidth: 1,
    borderColor: '#fff',
  },

  divisor: {
    height: 1,
    backgroundColor: '#eadcf1',
    marginTop: 14,
  },
  listaTitulo: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2b1b33',
    marginTop: 14,
  },
  vazioTxt: {
    color: '#666',
    fontSize: 12,
    marginTop: 10,
  },
  lista: {
    marginTop: 10,
    gap: 8,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  itemTxt: {
    flex: 1,
  },
  itemNome: {
    fontSize: 14,
    fontWeight: '700',
    color: '#2b1b33',
  },
  itemSub: {
    fontSize: 12,
    color: '#666',
    marginTop: 1,
  },
  riscado: {
    textDecorationLine: 'line-through',
    color: '#999',
  },
  check: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOff: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
  },
  badgeTxt: {
    fontSize: 11,
    fontWeight: '700',
  },
  ico: {
    padding: 4,
  },

  addBloco: {
    alignItems: 'center',
    paddingVertical: 16,
    marginTop: 8,
  },
  addTitulo: {
    fontSize: 14,
    fontWeight: '800',
    color: '#2b1b33',
    marginTop: 6,
  },
  addSub: {
    fontSize: 12,
    color: '#666',
    marginTop: 3,
    textAlign: 'center',
  },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 16,
    maxHeight: '90%',
  },
  sheetTit: {
    fontSize: 16,
    fontWeight: '800',
    color: '#2b1b33',
  },
  sheetSub: {
    fontSize: 12,
    color: '#666',
    marginBottom: 10,
  },
  lab: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2b1b33',
    marginTop: 8,
    marginBottom: 4,
  },
  inp: {
    borderWidth: 1,
    borderColor: '#eadcf1',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#fbf5fe',
  },
  multi: {
    minHeight: 60,
    textAlignVertical: 'top',
  },
  cores: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  cor: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#eadcf1',
    borderRadius: 14,
    paddingHorizontal: 8,
    paddingVertical: 5,
    gap: 5,
  },
  corSel: {
    borderColor: ROXO,
    backgroundColor: '#f6e9fc',
  },
  corDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  corTxt: {
    fontSize: 11,
    color: '#444',
  },
  btns: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  cancel: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#eadcf1',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelTxt: {
    color: '#666',
    fontWeight: '700',
  },
  ok: {
    flex: 1,
    backgroundColor: ROXO,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  okTxt: {
    color: '#fff',
    fontWeight: '700',
  },
});
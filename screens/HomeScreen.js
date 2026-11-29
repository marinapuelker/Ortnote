import React, { useEffect, useMemo, useState } from 'react';
import {FlatList, View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Alert,} from 'react-native';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../firebase';
import Post from '../components/Post';
import { alternarCurtida } from '../services/posts';
import { registrarBusca, registrarEscolha, carregarHistorico } from '../services/buscas';
import { postCorrespondeBusca, montarPreferencias } from '../utils/busca';
import { MATERIAS, SERIES, corTexto } from '../screens/NovoPost';

const COR_SERIE = '#6d4c8f';
const COR_TIPO = '#9e2ad3';

function FiltroChip({ label, cor, ativo, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      style={[
        styles.chip,
        { borderColor: cor },
        ativo && { backgroundColor: cor },
      ]}
    >
      <Text style={[styles.chipTexto, { color: ativo ? corTexto(cor) : cor }]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

export default function HomeScreen() {
  const [posts, setPosts] = useState([]);
  const [historico, setHistorico] = useState([]);

  const [textoDigitado, setTextoDigitado] = useState('');
  const [termo, setTermo] = useState('');
  const [materia, setMateria] = useState(null);
  const [serie, setSerie] = useState(null);
  const [tipo, setTipo] = useState(null);

   const [filtrosAbertos, setFiltrosAbertos] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'posts'), orderBy('createdAt', 'desc'), limit(200));
    return onSnapshot(
      q,
      (snap) => setPosts(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
      (erro) => console.log('Erro ao carregar posts:', erro.message)
    );
  }, []);

  useEffect(() => {
    return onAuthStateChanged(auth, (user) => {
      if (user) carregarHistorico().then(setHistorico);
      else setHistorico([]);
    });
  }, []);

  const preferencias = useMemo(() => montarPreferencias(historico), [historico]);

  const materiasOrdenadas = useMemo(
    () =>
      [...MATERIAS].sort(
        (a, b) => (preferencias.materia[b.nome] ?? 0) - (preferencias.materia[a.nome] ?? 0)
      ),
    [preferencias]
  );

  const seriesOrdenadas = useMemo(
    () =>
      [...SERIES].sort(
        (a, b) => (preferencias.serie[b] ?? 0) - (preferencias.serie[a] ?? 0)
      ),
    [preferencias]
  );

  const exibidos = useMemo(
    () => posts.filter((p) => postCorrespondeBusca(p, { termo, materia, serie, tipo })),
    [posts, termo, materia, serie, tipo]
  );

  const filtrosAtivos = [
    materia,
    serie,
    tipo === 'pdf' ? 'PDF' : tipo === 'imagem' ? 'Imagem' : null,
  ].filter(Boolean);

  const temFiltro = filtrosAtivos.length > 0 || !!termo;

  function pesquisar() {
    const novo = textoDigitado.trim();
    setTermo(novo);
    if (novo) {
      registrarBusca(novo);
      setHistorico((h) => [{ campo: 'busca', termo: novo }, ...h]);
    }
  }

  function limparBusca() {
    setTextoDigitado('');
    setTermo('');
  }

  function limparFiltros() {
    setMateria(null);
    setSerie(null);
    setTipo(null);
  }

  const estado = { materia, serie, tipo };
  const definir = { materia: setMateria, serie: setSerie, tipo: setTipo };

  function escolher(campo, valor) {
    const novo = estado[campo] === valor ? null : valor;
    definir[campo](novo);
    if (novo) {
      registrarEscolha(termo, campo, novo);
      setHistorico((h) => [{ campo, valor: novo, termo }, ...h]);
    }
  }

  const cabecalho = (
  <View style={styles.cabecalho}>
    <View style={styles.campoBusca}>
      <TouchableOpacity onPress={pesquisar} hitSlop={8}>
        <Ionicons name="search" size={18} color="#8607cf" />
      </TouchableOpacity>
      <TextInput
        style={styles.inputBusca}
        placeholder="Pesquisar por palavras-chave..."
        placeholderTextColor="#999"
        value={textoDigitado}
        onChangeText={setTextoDigitado}
        onSubmitEditing={pesquisar}
        returnKeyType="search"
        autoCorrect={false}
      />
      {!!textoDigitado && (
        <TouchableOpacity onPress={limparBusca} hitSlop={8}>
          <Ionicons name="close-circle" size={18} color="#999" />
        </TouchableOpacity>
      )}
    </View>

    <TouchableOpacity
      style={styles.botaoFiltros}
      onPress={() => setFiltrosAbertos((v) => !v)}
      accessibilityRole="button"
    >
      <Text style={styles.botaoFiltrosTexto}>
        Filtros{filtrosAtivos.length ? ` (${filtrosAtivos.length})` : ''}
      </Text>
      <Ionicons
        name={filtrosAbertos ? 'chevron-up' : 'chevron-down'}
        size={16}
        color="#9e2ad3"
      />
    </TouchableOpacity>

    {filtrosAbertos && (
      <>
        <Text style={styles.rotulo}>Matéria</Text>
        <View style={styles.linhaQuebra}>
          {materiasOrdenadas.map(({ nome, cor }) => (
            <FiltroChip
              key={nome}
              label={nome}
              cor={cor}
              ativo={materia === nome}
              onPress={() => escolher('materia', nome)}
            />
          ))}
        </View>

        <Text style={styles.rotulo}>Série</Text>
        <View style={styles.linhaQuebra}>
          {seriesOrdenadas.map((nome) => (
            <FiltroChip
              key={nome}
              label={nome}
              cor={COR_SERIE}
              ativo={serie === nome}
              onPress={() => escolher('serie', nome)}
            />
          ))}
        </View>

        <Text style={styles.rotulo}>Tipo</Text>
        <View style={styles.linhaQuebra}>
          <FiltroChip label="PDF" cor={COR_TIPO} ativo={tipo === 'pdf'} onPress={() => escolher('tipo', 'pdf')} />
          <FiltroChip label="Imagem" cor={COR_TIPO} ativo={tipo === 'imagem'} onPress={() => escolher('tipo', 'imagem')} />
        </View>
      </>
    )}

    {temFiltro && (
      <View style={styles.faixaAtivos}>
        <Text style={styles.textoAtivos} numberOfLines={1}>
          {termo ? `Busca: "${termo}"` : ''}
          {termo && filtrosAtivos.length ? ' · ' : ''}
          {filtrosAtivos.join(' · ')}
        </Text>
        <TouchableOpacity
          onPress={() => {
            limparFiltros();
            limparBusca();
          }}
          hitSlop={8}
        >
          <Text style={styles.removerTexto}>Limpar</Text>
        </TouchableOpacity>
      </View>
    )}
  </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={exibidos}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Post
            post={item}
            onLike={(p) => alternarCurtida(p).catch((e) => Alert.alert('Erro', e.message))}
          />
        )}
        ListHeaderComponent={cabecalho}
        ListEmptyComponent={
          <Text style={styles.vazio}>
            {temFiltro ? 'Nenhuma publicação encontrada com esses filtros.' : 'Nenhuma publicação ainda.'}
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#fff' 
  },
  cabecalho: { 
    paddingHorizontal: 12, 
    paddingTop: 12, 
    paddingBottom: 4 
  },
  campoBusca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1.5,
    borderColor: '#e6d3f2',
    borderRadius: 16,
    paddingHorizontal: 12,
    height: 46,
  },
  inputBusca: { 
    flex: 1, 
    fontSize: 15, 
    color: '#222' 
  },
  rotulo: { 
    fontSize: 12, 
    fontWeight: '700', 
    color: '#777', 
    marginTop: 12, 
    marginBottom: 6 
  },
  linhaQuebra: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingVertical: 5,
    paddingHorizontal: 10,
    borderRadius: 16,
    borderWidth: 1.5,
    backgroundColor: '#fff',
  },
  chipTexto: { 
    fontWeight: '700', 
    fontSize: 12 
  },
  faixaAtivos: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#f6e9fc',
    borderRadius: 10,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginTop: 12,
    marginBottom: 6,
  },
  vazio: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginLeft: 7,
  },
  botaoFiltros: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: 10,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#e6d3f2',
  },
   botaoFiltrosTexto: { 
    color: '#9e2ad3', 
    fontWeight: '700', 
    fontSize: 13 
  },
});
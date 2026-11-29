import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {View, Text, SectionList, Image, TouchableOpacity, StyleSheet, Modal, ScrollView, ActivityIndicator,} from 'react-native';
import { collection, query, orderBy, limit, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { auth, db } from '../firebase';
import Post from '../components/Post';
import { alternarCurtida } from '../services/posts';
import { marcarTodasComoLidas } from '../services/notificacoes';

const PASSO = 20;
const FUNDO = '#ECECEC';

const ICONES = {
  curtida: { nome: 'heart', cor: '#e53935' },
  seguir: { nome: 'person-add', cor: '#3f51b5' },
  comentario: { nome: 'chatbubble', cor: '#2e9e5b' },
};

const TEXTOS = {
  curtida: 'curtiu o seu post',
  seguir: 'começou a seguir você',
  comentario: 'comentou no seu post',
};

function dataDe(n) {
  return n.criadoEm?.toDate?.() ?? new Date();
}

function grupoDe(data) {
  const agora = new Date();
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const ontem = new Date(hoje);
  ontem.setDate(ontem.getDate() - 1);

  if (data >= hoje) return 'Hoje';
  if (data >= ontem) return 'Ontem';
  return 'Anteriores';
}

function tempoRelativo(data) {
  const min = Math.floor((Date.now() - data.getTime()) / 60000);
  if (min < 1) return 'agora';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} h`;
  return `${Math.floor(h / 24)} d`;
}

function montarSecoes(lista) {
  return ['Hoje', 'Ontem', 'Anteriores']
    .map((titulo) => ({
      title: titulo,
      data: lista.filter((n) => grupoDe(dataDe(n)) === titulo),
    }))
    .filter((s) => s.data.length > 0);
}

function LinhaNotificacao({ item, onPress }) {
  const icone = ICONES[item.tipo] ?? ICONES.curtida;

  return (
    <TouchableOpacity style={styles.linha} activeOpacity={0.7} onPress={onPress}>
      <View style={styles.avatarArea}>
        <View style={[styles.avatar, styles.avatarVazio]}>
          <Ionicons name="person" size={24} color="#fff" />
        </View>
        <View style={styles.selo}>
          <Ionicons name={icone.nome} size={12} color={icone.cor} />
        </View>
      </View>

      <View style={styles.textoArea}>
        <Text style={styles.texto}>
          <Text style={styles.nomeNegrito}>{item.deNome}</Text>{' '}
          {TEXTOS[item.tipo] ?? ''}
        </Text>
        <Text style={styles.tempo}>{tempoRelativo(dataDe(item))}</Text>
      </View>
    </TouchableOpacity>
  );
}

export default function NotificationsScreen() {
  const [notificacoes, setNotificacoes] = useState([]);
  const [limite, setLimite] = useState(PASSO);
  const [carregando, setCarregando] = useState(true);
  const [postAberto, setPostAberto] = useState(null);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(
      collection(db, 'users', user.uid, 'notificacoes'),
      orderBy('criadoEm', 'desc'),
      limit(limite)
    );

    return onSnapshot(
      q,
      (snap) => {
        setNotificacoes(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
        setCarregando(false);
      },
      (erro) => {
        console.log('Erro ao carregar notificações:', erro.message);
        setCarregando(false);
      }
    );
  }, [limite]);
  useFocusEffect(
    useCallback(() => {
      marcarTodasComoLidas().catch((e) => console.log(e.message));
    }, [])
  );

  const secoes = useMemo(() => montarSecoes(notificacoes), [notificacoes]);

  async function abrirNotificacao(n) {
    if (!n.postId) return; 
    try {
      const snap = await getDoc(doc(db, 'posts', n.postId));
      if (snap.exists()) {
        setPostAberto({ id: snap.id, ...snap.data() });
      } else {
        alert('Essa publicação não existe mais.');
      }
    } catch (e) {
      alert('Não foi possível abrir a publicação: ' + e.message);
    }
  }

  return (
    <View style={styles.container}>
      {carregando ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#8607cf" />
      ) : (
        <SectionList
          sections={secoes}
          keyExtractor={(item) => item.id}
          renderSectionHeader={({ section }) => (
            <Text style={styles.secao}>{section.title.toUpperCase()}</Text>
          )}
          renderItem={({ item }) => (
            <LinhaNotificacao item={item} onPress={() => abrirNotificacao(item)} />
          )}
          ListEmptyComponent={
            <Text style={styles.vazio}>Você ainda não tem notificações.</Text>
          }
          ListFooterComponent={
            notificacoes.length >= limite ? (
              <TouchableOpacity style={styles.verMais} onPress={() => setLimite((l) => l + PASSO)}>
                <Text style={styles.verMaisTexto}>Ver mais</Text>
              </TouchableOpacity>
            ) : null
          }
          stickySectionHeadersEnabled={false}
          contentContainerStyle={{ paddingBottom: 110 }}
        />
      )}

      <Modal
        visible={!!postAberto}
        animationType="slide"
        onRequestClose={() => setPostAberto(null)}
      >
        <View style={styles.modal}>
          <View style={styles.modalTopo}>
            <TouchableOpacity onPress={() => setPostAberto(null)} hitSlop={10}>
              <Ionicons name="arrow-back" size={26} color="#222" />
            </TouchableOpacity>
            <Text style={styles.modalTitulo}>Publicação</Text>
            <View style={{ width: 26 }} />
          </View>

          <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
            {postAberto && (
              <Post
                post={postAberto}
                onLike={(p) => alternarCurtida(p).catch((e) => alert(e.message))}
              />
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: FUNDO 
  },
  secao: {
    fontSize: 12,
    fontWeight: '600',
    color: '#555',
    paddingHorizontal: 16,
    marginTop: 14,
    marginBottom: 4,
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  avatarArea: { 
    width: 52, 
    height: 52 
  },
  avatar: { 
    width: 52, 
    height: 52, 
    borderRadius: 26 
  },
  avatarVazio: {
    backgroundColor: '#b9a2cf',
    justifyContent: 'center',
    alignItems: 'center',
  },
  selo: {
    position: 'absolute',
    right: -4,
    bottom: -4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  textoArea: { 
    flex: 1, 
    marginLeft: 12
  },
  texto: { 
    fontSize: 15, 
    color: '#222', 
    lineHeight: 20 
  },
  nomeNegrito: { 
    fontWeight: '700' 
  },
  tempo: { 
    fontSize: 12, 
    color: '#777', 
    marginTop: 2 
  },
  verMais: { 
    alignSelf: 'center', 
    paddingVertical: 16 
  },
  verMaisTexto: { 
    fontSize: 15, 
    fontWeight: '600', 
    color: '#333' 
  },
  vazio: { 
    textAlign: 'center', 
    color: '#888', 
    marginTop: 40 
  },
  modal: { 
    flex: 1, 
    backgroundColor: '#fff', 
    paddingTop: 40 
  },
  modalTopo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  modalTitulo: { 
    fontSize: 16, 
    fontWeight: '700', 
    color: '#222' 
  },
});
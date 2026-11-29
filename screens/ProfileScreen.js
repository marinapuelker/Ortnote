import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, Image, FlatList, TouchableOpacity, Modal, ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { auth, db } from '../firebase';
import { ouvirPerfil } from '../services/perfil';
import { alternarCurtida } from '../services/posts';
import Post from '../components/Post';

export default function ProfileScreen({ navigation }) {
  const [meusPosts, setMeusPosts] = useState([]);
  const [biografia, setBiografia] = useState('');
  const [postAbertoId, setPostAbertoId] = useState(null);
  const nome = auth.currentUser?.displayName ?? 'Usuário';

  useEffect(() => {
    return ouvirPerfil((perfil) => setBiografia(perfil.biografia ?? ''));
  }, []);

  useEffect(() => {
    const user = auth.currentUser;
    if (!user) return;

    const q = query(collection(db, 'posts'), where('userId', '==', user.uid));

    return onSnapshot(
      q,
      (snap) => {
        const lista = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
        const agora = Date.now() / 1000;
        lista.sort((a, b) => (b.createdAt?.seconds ?? agora) - (a.createdAt?.seconds ?? agora));
        setMeusPosts(lista);
      },
      (erro) => console.log('Erro ao carregar meus posts:', erro.code, erro.message)
    );
  }, []);

  const postAberto = meusPosts.find((p) => p.id === postAbertoId);
  const totalCurtidas = meusPosts.reduce((soma, p) => soma + (p.likedBy?.length ?? 0), 0);

  const cabecalho = (
    <View style={styles.topo}>
      <View style={styles.linhaPrincipal}>
        <Ionicons name="person-circle" size={86} color="#BC72DE" />

        <View style={styles.estatisticas}>
          <View style={styles.estatistica}>
            <Text style={styles.estatNumero}>{meusPosts.length}</Text>
            <Text style={styles.estatRotulo}>publicações</Text>
          </View>
          <View style={styles.estatistica}>
            <Text style={styles.estatNumero}>{totalCurtidas}</Text>
            <Text style={styles.estatRotulo}>curtidas</Text>
          </View>
        </View>
      </View>

      <Text style={styles.nome}>{nome}</Text>
      {!!biografia && <Text style={styles.bio}>{biografia}</Text>}

      <TouchableOpacity
        style={styles.botaoEditar}
        onPress={() => navigation.navigate('Perfil')}
        activeOpacity={0.8}
      >
        <Text style={styles.botaoEditarTexto}>Editar perfil</Text>
      </TouchableOpacity>

      <View style={styles.abaGrade}>
        <Ionicons name="grid-outline" size={24} color="#9e2ad3" />
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={meusPosts}
        keyExtractor={(item) => item.id}
        numColumns={3}
        ListHeaderComponent={cabecalho}
        ListEmptyComponent={
          <Text style={styles.vazio}>Você ainda não publicou nada.</Text>
        }
        contentContainerStyle={{ paddingBottom: 110 }}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.celula}
            activeOpacity={0.85}
            onPress={() => setPostAbertoId(item.id)}
          >
            {item.tipo === 'pdf' ? (
              <View style={styles.celulaPdf}>
                <Ionicons name="document-text" size={40} color="#9e2ad3" />
                <Text style={styles.celulaPdfTexto} numberOfLines={2}>{item.materia}</Text>
                <Ionicons
                  name="document-text-outline"
                  size={18}
                  color="#9e2ad3"
                  style={styles.iconeCanto}
                />
              </View>
            ) : (
              <Image source={{ uri: item.arquivoUrl }} style={styles.celulaImg} />
            )}
          </TouchableOpacity>
        )}
      />

      <Modal
        visible={!!postAberto}
        animationType="slide"
        onRequestClose={() => setPostAbertoId(null)}
      >
        <View style={styles.modal}>
          <View style={styles.modalTopo}>
            <TouchableOpacity onPress={() => setPostAbertoId(null)} hitSlop={10}>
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
    backgroundColor: '#ffffff' 
  },
  topo: { 
    paddingTop: 16 
  },
  linhaPrincipal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 24,
  },
  estatisticas: { 
    flex: 1, 
    flexDirection: 'row', 
    justifyContent: 'space-around' 
  },
  estatistica: { 
    alignItems: 'center' 
  },
  estatNumero: { 
    fontSize: 18, 
    fontWeight: '700', 
    color: '#222' 
  },
  estatRotulo: { 
    fontSize: 13, 
    color: '#555', 
    marginTop: 2 
  },
  nome: { 
    fontSize: 15, 
    fontWeight: '700', 
    color: '#222', 
    marginTop: 10, 
    paddingHorizontal: 16 
  },
  bio: { 
    fontSize: 14, 
    color: '#333', 
    marginTop: 4, 
    paddingHorizontal: 16 
  },
  botaoEditar: {
    marginTop: 14,
    marginHorizontal: 16,
    backgroundColor: '#f3e6fa',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  botaoEditarTexto: { 
    color: '#9e2ad3', 
    fontWeight: '700', 
    fontSize: 14 
  },
  abaGrade: {
    marginTop: 16,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#cccccc',
    marginBottom: 1,
  },
  celula: { 
    width: '33.333%', 
    aspectRatio: 3 / 4, 
    padding: 0.5 
  },
  celulaImg: { 
    width: '100%', 
    height: '100%', 
    backgroundColor: '#eee' 
  },
  celulaPdf: {
    flex: 1,
    backgroundColor: '#f1e0f8',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 6,
  },
  celulaPdfTexto: { 
    color: '#9e2ad3', 
    fontSize: 12, 
    fontWeight: '600', 
    marginTop: 6, 
    textAlign: 'center' 
  },
  iconeCanto: { 
    position: 'absolute', 
    top: 6, 
    right: 6 
  },
  vazio: { 
    textAlign: 'center', 
    color: '#888', 
    marginTop: 30, 
    fontSize: 14 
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
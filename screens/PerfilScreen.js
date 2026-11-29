import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { salvarBiografia, ouvirPerfil } from '../services/perfil';

const COR_TOPO = '#B46DD6';
const COR_FUNDO = '#DDA0F5';
const BRANCO = '#fff';

export default function PerfilScreen({ navigation }) {
  const [imagemPerfil, setImagemPerfil] = useState(null);
  const [biografia, setBiografia] = useState('');
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    return ouvirPerfil((perfil) => setBiografia(perfil.biografia ?? ''));
  }, []);

  function comecarEdicao() {
    setRascunho(biografia);
    setEditando(true);
  }

  async function salvar() {
    try {
      setSalvando(true);
      await salvarBiografia(rascunho);
      setEditando(false);
    } catch (e) {
      alert('Não foi possível salvar: ' + e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function escolherFoto() {
    const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissao.granted) {
      alert('Precisamos de permissão para acessar a sua galeria de fotos!');
      return;
    }
    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (!resultado.canceled) {
      setImagemPerfil(resultado.assets[0].uri);
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.topo}>
        <View style={styles.linhaTopo}>
          <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={8}>
            <Ionicons name="arrow-back" size={22} color={BRANCO} />
          </TouchableOpacity>
        </View>

        <View style={styles.avatarArea}>
          <TouchableOpacity onPress={escolherFoto} activeOpacity={0.8} style={styles.avatar}>
            {imagemPerfil ? (
              <Image source={{ uri: imagemPerfil }} style={styles.avatarImg} />
            ) : (
              <Ionicons name="person" size={44} color="#6b6b6b" />
            )}
          </TouchableOpacity>
          <View style={styles.badgeMais}>
            <Ionicons name="add" size={12} color={COR_TOPO} />
          </View>
        </View>

        <Text style={styles.nome}>Nome perfil</Text>

        <View style={styles.bioBox}>
          {editando ? (
            <>
              <TextInput
                style={styles.bioInput}
                value={rascunho}
                onChangeText={setRascunho}
                placeholder="Escreva sobre você"
                placeholderTextColor="rgba(255,255,255,0.7)"
                multiline
                maxLength={150}
                autoFocus
              />
              <View style={styles.bioAcoes}>
                <TouchableOpacity onPress={() => setEditando(false)}>
                  <Text style={styles.bioBotao}>Cancelar</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={salvar} disabled={salvando}>
                  <Text style={[styles.bioBotao, { fontWeight: '700' }]}>
                    {salvando ? 'Salvando...' : 'Salvar'}
                  </Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <TouchableOpacity style={styles.bioToque} onPress={comecarEdicao} activeOpacity={0.8}>
              <Text style={styles.bioTexto}>{biografia || 'Biografia'}</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <View style={styles.corpo}>
        <View style={styles.losangos}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={styles.losango}>
              <Ionicons name="add" size={22} color={BRANCO} style={styles.losangoIcone} />
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COR_FUNDO,
  },

  topo: {
    backgroundColor: COR_TOPO,
    paddingTop: 45,
    paddingHorizontal: 20,
    paddingBottom: 24,
    alignItems: 'center',
  },
  linhaTopo: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  avatarArea: {
    marginTop: 16,
    width: 90,
    height: 90,
  },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#d9d9d9',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  badgeMais: {
    position: 'absolute',
    bottom: 2,
    left: 10,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: BRANCO,
    justifyContent: 'center',
    alignItems: 'center',
  },

  nome: {
    color: BRANCO,
    fontSize: 20,
    fontWeight: '700',
    marginTop: 10,
  },

  bioBox: {
    alignSelf: 'stretch',
    marginTop: 16,
    marginHorizontal: 10,
    minHeight: 80,
    borderWidth: 1.5,
    borderColor: BRANCO,
    borderRadius: 14,
    padding: 12,
  },
  bioToque: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bioTexto: {
    color: BRANCO,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  bioInput: {
    color: BRANCO,
    fontSize: 14,
    minHeight: 50,
    textAlign: 'center',
    textAlignVertical: 'top',
    outlineStyle: 'none',
  },
  bioAcoes: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 20,
    marginTop: 8,
  },
  bioBotao: {
    color: BRANCO,
    fontSize: 14,
  },

  corpo: {
    flex: 1,
    paddingTop: 30,
  },
  losangos: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 36,
  },
  losango: {
    width: 44,
    height: 44,
    borderWidth: 2,
    borderColor: BRANCO,
    transform: [{ rotate: '45deg' }],
    justifyContent: 'center',
    alignItems: 'center',
  },
  losangoIcone: {
    transform: [{ rotate: '-45deg' }],
  },
});
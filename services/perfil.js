import { doc, setDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '../firebase';

export async function salvarBiografia(texto) {
  const user = auth.currentUser;
  if (!user) throw new Error('Você precisa estar logada');

  await setDoc(
    doc(db, 'users', user.uid),
    { biografia: texto.trim(), atualizadoEm: serverTimestamp() },
    { merge: true }
  );
}

export function ouvirPerfil(callback) {
  const user = auth.currentUser;
  if (!user) return () => {};

  return onSnapshot(
    doc(db, 'users', user.uid),
    (snap) => callback(snap.data() ?? {}),
    (erro) => console.log('Erro ao carregar perfil:', erro.code, erro.message)
  );
}
import {
  collection, doc, setDoc, deleteDoc, getDocs, query, where,
  writeBatch, onSnapshot, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '../firebase';

function idDaNotificacao(deUid, tipo, postId) {
  return `${deUid}_${tipo}_${postId ?? 'perfil'}`;
}

export async function criarNotificacao(paraUid, { tipo, postId = null }) {
  const user = auth.currentUser;
  if (!user || !paraUid || paraUid === user.uid) return; 

  const ref = doc(db, 'users', paraUid, 'notificacoes', idDaNotificacao(user.uid, tipo, postId));
  await setDoc(ref, {
    tipo,
    postId,
    deUid: user.uid,
    deNome: user.displayName ?? 'Alguém',
    lida: false,
    criadoEm: serverTimestamp(),
  });
}

export async function removerNotificacao(paraUid, { tipo, postId = null }) {
  const user = auth.currentUser;
  if (!user || !paraUid || paraUid === user.uid) return;

  await deleteDoc(doc(db, 'users', paraUid, 'notificacoes', idDaNotificacao(user.uid, tipo, postId)));
}

export async function marcarTodasComoLidas() {
  const user = auth.currentUser;
  if (!user) return;

  const snap = await getDocs(
    query(collection(db, 'users', user.uid, 'notificacoes'), where('lida', '==', false))
  );
  if (snap.empty) return;

  const lote = writeBatch(db);
  snap.docs.forEach((d) => lote.update(d.ref, { lida: true }));
  await lote.commit();
}

export function ouvirNaoLidas(callback) {
  const user = auth.currentUser;
  if (!user) {
    callback(0);
    return () => {};
  }
  return onSnapshot(
    query(collection(db, 'users', user.uid, 'notificacoes'), where('lida', '==', false)),
    (snap) => callback(snap.size),
    (erro) => console.log('Erro ao contar notificações:', erro.message)
  );
}
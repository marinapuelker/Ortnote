import { useEffect, useState } from 'react';
import { ouvirPerfilDe } from '../services/perfil';

export function useFotoPerfil(uid) {
  const [foto, setFoto] = useState(null);

  useEffect(() => {
    if (!uid) return;
    return ouvirPerfilDe(uid, (perfil) => setFoto(perfil.fotoUrl ?? null));
  }, [uid]);

  return foto;
}
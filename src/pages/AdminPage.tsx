import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { upload } from '@vercel/blob/client';
import { categories } from '../data/collections';
import { compressImage } from '../lib/compressImage';
import type { Manifest, ManifestPhoto } from '../lib/catalog';

function slugifyFilename(name: string): string {
  const base = name.replace(/\.[^./\\]+$/, '');
  const slug = base
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'foto';
}

type AuthState = 'checking' | 'signed-out' | 'signed-in';

export function AdminPage() {
  const [authState, setAuthState] = useState<AuthState>('checking');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState(categories[0].slug);
  const [manifest, setManifest] = useState<Manifest>({});
  const [loadingPhotos, setLoadingPhotos] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingPathname, setDeletingPathname] = useState<string | null>(null);

  const loadPhotos = () => {
    setLoadingPhotos(true);
    fetch('/api/admin/list')
      .then((response) => response.json())
      .then((data: Manifest) => setManifest(data))
      .catch(() => setUploadError('Não foi possível carregar as fotos.'))
      .finally(() => setLoadingPhotos(false));
  };

  useEffect(() => {
    fetch('/api/admin/session')
      .then((response) => response.json())
      .then((data: { authenticated: boolean }) => {
        setAuthState(data.authenticated ? 'signed-in' : 'signed-out');
        if (data.authenticated) loadPhotos();
      })
      .catch(() => setAuthState('signed-out'));
  }, []);

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError(null);
    try {
      const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        setLoginError('Senha incorreta.');
        return;
      }
      setPassword('');
      setAuthState('signed-in');
      loadPhotos();
    } catch {
      setLoginError('Não foi possível conectar. Tente de novo.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    setAuthState('signed-out');
    setManifest({});
  };

  const handleFilesSelected = async (event: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = ''; // permite escolher o mesmo arquivo de novo depois, se precisar
    if (files.length === 0) return;

    setIsUploading(true);
    setUploadError(null);

    for (let i = 0; i < files.length; i++) {
      const original = files[i];
      setUploadStatus(files.length > 1 ? `Enviando foto ${i + 1} de ${files.length}…` : 'Enviando foto…');

      try {
        const compressed = await compressImage(original);
        const pathname = `catalog/${selectedSlug}/${Date.now()}-${slugifyFilename(original.name)}.jpg`;

        const blob = await upload(pathname, compressed, {
          access: 'public',
          handleUploadUrl: '/api/admin/upload',
        });

        const confirmResponse = await fetch('/api/admin/confirm', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ url: blob.url, pathname: blob.pathname }),
        });
        if (!confirmResponse.ok) {
          throw new Error('Falha ao registrar a foto no catálogo.');
        }
      } catch (error) {
        console.error(error);
        setUploadError(`Não foi possível enviar "${original.name}". Tente de novo.`);
      }
    }

    setUploadStatus(null);
    setIsUploading(false);
    loadPhotos();
  };

  const handleDelete = async (photo: ManifestPhoto) => {
    if (!window.confirm('Excluir esta foto? Não tem como desfazer.')) return;

    setDeletingPathname(photo.pathname);
    try {
      const response = await fetch('/api/admin/delete', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pathname: photo.pathname }),
      });
      if (!response.ok) throw new Error('Falha ao excluir.');
      loadPhotos();
    } catch {
      setUploadError('Não foi possível excluir essa foto. Tente de novo.');
    } finally {
      setDeletingPathname(null);
    }
  };

  if (authState === 'checking') {
    return (
      <section className="admin-page wrap">
        <p className="admin-loading">Carregando…</p>
      </section>
    );
  }

  if (authState === 'signed-out') {
    return (
      <section className="admin-page admin-login wrap">
        <span className="section-label">Área restrita</span>
        <h1>Painel Saffir Joias</h1>
        <form onSubmit={handleLogin} className="admin-login-form">
          <label htmlFor="admin-password">Senha</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoFocus
            required
          />
          {loginError && <p className="admin-error">{loginError}</p>}
          <button className="btn btn-primary" type="submit" disabled={loggingIn}>
            {loggingIn ? 'Entrando…' : 'Entrar'}
          </button>
        </form>
      </section>
    );
  }

  const currentPhotos = manifest[selectedSlug] ?? [];

  return (
    <section className="admin-page wrap">
      <div className="admin-header">
        <div>
          <span className="section-label">Painel</span>
          <h1>Fotos das coleções</h1>
        </div>
        <button className="btn btn-ghost btn-sm" type="button" onClick={handleLogout}>
          Sair
        </button>
      </div>

      <div className="admin-category-picker">
        {categories.map((category) => (
          <button
            key={category.slug}
            type="button"
            className={`admin-category-btn ${category.slug === selectedSlug ? 'active' : ''}`}
            onClick={() => setSelectedSlug(category.slug)}
          >
            {category.title}
          </button>
        ))}
      </div>

      <label className="admin-upload-dropzone btn btn-outline">
        {isUploading ? (uploadStatus ?? 'Enviando…') : 'Escolher fotos para enviar'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={handleFilesSelected}
          disabled={isUploading}
        />
      </label>
      {uploadError && <p className="admin-error">{uploadError}</p>}

      {loadingPhotos ? (
        <p className="admin-loading">Carregando fotos…</p>
      ) : currentPhotos.length === 0 ? (
        <p className="admin-loading">Nenhuma foto enviada ainda nesta categoria.</p>
      ) : (
        <div className="cat-grid admin-grid">
          {currentPhotos.map((photo) => (
            <div className="cat-item admin-item" key={photo.pathname}>
              <img src={photo.url} alt="" loading="lazy" />
              <button
                type="button"
                className="admin-delete-btn"
                onClick={() => handleDelete(photo)}
                disabled={deletingPathname === photo.pathname}
                aria-label="Excluir foto"
              >
                {deletingPathname === photo.pathname ? '…' : '✕'}
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

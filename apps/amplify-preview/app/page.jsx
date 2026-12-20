'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { useEffect, useState } from 'react';

let client;
function backend() {
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY);
  return client;
}

export default function Home() {
  const [account, setAccount] = useState(undefined);
  const [resources, setResources] = useState([]);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  async function loadResources() {
    const { data, error } = await backend().from('saved_resources').select('id, title, url').order('id', { ascending: false });
    if (error) throw error;
    setResources(data);
  }

  useEffect(() => {
    async function load() {
      const { data, error } = await backend().auth.getSession();
      if (error) throw error;
      setAccount(data.session?.user ?? null);
      if (data.session) await loadResources();
    }
    load().catch(() => {
      setAccount(null);
      setMessage('Không thể kết nối. Hãy tải lại trang để thử lại.');
    });
  }, []);

  function openAuth(page) {
    try {
      window.location.assign(backend().auth.hostedSignInUrl({ redirectUri: window.location.origin + '/', page }));
    } catch {
      setMessage('Không thể mở trang đăng nhập.');
    }
  }

  async function saveResource(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const title = String(values.get('title') ?? '').trim();
    const url = URL.parse(String(values.get('url') ?? '').trim());
    if (!title || url?.protocol !== 'https:' || url.username || url.password) {
      setMessage('Nhập tên tài nguyên và một liên kết HTTPS hợp lệ.');
      return;
    }

    setSaving(true);
    setMessage('');
    try {
      const { error } = await backend().from('saved_resources').insert({ title, url: url.href });
      if (error) throw error;
      form.reset();
      await loadResources();
    } catch {
      setMessage('Không thể lưu tài nguyên. Hãy thử lại.');
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    const { error } = await backend().auth.signOut();
    if (error) {
      setMessage('Không thể đăng xuất. Hãy thử lại.');
      return;
    }
    setResources([]);
    setAccount(null);
    setMessage('');
  }

  return <main>
    <header>
      <h1>Thư viện Lab</h1>
      <p>Lưu liên kết đến tài liệu, slide và công cụ dùng trong công việc của bạn.</p>
    </header>
    <section>
      {account === undefined && <p role="status">Đang kiểm tra phiên đăng nhập…</p>}
      {account === null && <div className="actions">
        <button onClick={() => openAuth('sign-in')}>Đăng nhập</button>
        <button className="secondary" onClick={() => openAuth('sign-up')}>Đăng ký</button>
      </div>}
      {account && <>
        <div className="heading">
          <h2>Tài nguyên của tôi</h2>
          <button className="secondary" onClick={signOut}>Đăng xuất</button>
        </div>
        <form onSubmit={saveResource}>
          <label>Tên tài nguyên<input name="title" required maxLength={160} /></label>
          <label>Liên kết HTTPS<input name="url" type="url" required maxLength={2048} /></label>
          <button disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu liên kết'}</button>
        </form>
        {resources.length > 0
          ? <ul>{resources.map((resource) => (
            <li key={resource.id}>
              <a href={resource.url} target="_blank" rel="noopener noreferrer">{resource.title}</a>
            </li>
          ))}</ul>
          : <p>Chưa có tài nguyên.</p>}
      </>}
      {message && <p role="alert">{message}</p>}
    </section>
  </main>;
}

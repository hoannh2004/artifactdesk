'use client';

import Editor, { loader } from '@monaco-editor/react';
import { useSyncExternalStore } from 'react';

// Worker của Monaco không hiểu đường dẫn tương đối, nên cần địa chỉ đầy đủ. Tệp này chỉ chạy trên trình duyệt.
loader.config({ paths: { vs: window.location.origin + '/monaco/vs' } });

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
const isDark = () => {
  const { theme } = document.documentElement.dataset;
  return theme === 'dark' || (theme !== 'light' && systemTheme.matches);
};
function watchTheme(update: () => void) {
  const observer = new MutationObserver(update);
  observer.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  systemTheme.addEventListener('change', update);
  return () => {
    observer.disconnect();
    systemTheme.removeEventListener('change', update);
  };
}

export function HtmlEditor({ label, value, edit }: {
  label: string;
  value: string;
  edit: (html: string) => void;
}) {
  const dark = useSyncExternalStore(watchTheme, isDark);
  return <div className="overflow-hidden rounded-2xl border border-line">
    <Editor
      height="260px"
      language="html"
      theme={dark ? 'vs-dark' : 'light'}
      value={value}
      onChange={(html) => edit(html ?? '')}
      options={{ ariaLabel: label, minimap: { enabled: false }, tabSize: 2, scrollBeyondLastLine: false }}
    />
  </div>;
}

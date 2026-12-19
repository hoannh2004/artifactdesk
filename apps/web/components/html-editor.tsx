'use client';

import Editor, { loader } from '@monaco-editor/react';

loader.config({ paths: { vs: '/monaco/vs' } });

export function HtmlEditor({ label, value, edit }: {
  label: string;
  value: string;
  edit: (html: string) => void;
}) {
  return <div className="overflow-hidden rounded-lg border border-zinc-700">
    <Editor
      height="260px"
      language="html"
      theme="vs-dark"
      value={value}
      onChange={(html) => edit(html ?? '')}
      options={{ ariaLabel: label, minimap: { enabled: false }, tabSize: 2, scrollBeyondLastLine: false }}
    />
  </div>;
}

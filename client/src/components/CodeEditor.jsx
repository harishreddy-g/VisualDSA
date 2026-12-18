import { useEffect, useState, useRef } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { Loader2 } from 'lucide-react';

const LANG_MAP = {
  JavaScript: 'javascript',
  Java: 'java',
  C: 'c',
  'C++': 'cpp',
  'C#': 'csharp',
  Python: 'python',
};

function EditorLoader() {
  return (
    <div className="flex h-full min-h-[320px] items-center justify-center bg-[#100d1c]">
      <div className="flex flex-col items-center gap-3">
        <Loader2 size={24} className="animate-spin text-cyan-400" />
        <p className="text-xs text-slate-500">Loading editor...</p>
      </div>
    </div>
  );
}

export default function CodeEditor({ value, onChange, language = 'JavaScript', height = '100%' }) {
  const input = useRef(null);
  function insert(text) {
    const el=input.current;
    const {selectionStart:a,selectionEnd:b}=el;
    const pair=text.length===2&&text.trim();
    onChange(value.slice(0,a)+text.slice(0,pair?1:text.length)+(pair?value.slice(a,b)+text[1]:'')+value.slice(b));
    const caret=pair?b+1:a+text.length;
    el.focus();
    requestAnimationFrame(()=>el.setSelectionRange(caret,caret));
  }
  const monacoLang = LANG_MAP[language] || 'javascript';
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 1023px)').matches);
  const [usePlainEditor, setUsePlainEditor] = useState(false);
  const [editorReady, setEditorReady] = useState(false);

  useEffect(() => {
    const media = window.matchMedia('(max-width: 1023px)');
    function update() { setCompact(media.matches); }
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (compact || editorReady) return undefined;
    const timeout = setTimeout(() => setUsePlainEditor(true), 4500);
    return () => clearTimeout(timeout);
  }, [compact, editorReady]);

  if (compact || usePlainEditor) {
    return (
      <div>
      {compact && <div className="flex gap-1 overflow-x-auto bg-slate-900 px-2 py-1" role="group" aria-label="Code shortcuts">
        {['  ','()','[]','{}','=',':',';','<','>','+','-','_'].map(symbol=><button key={symbol}
          className="min-h-11 min-w-11 rounded-lg border border-slate-700 font-mono text-violet-100"
          type="button" onPointerDown={e=>e.preventDefault()} onClick={()=>insert(symbol)}>{symbol.trim()||'Tab'}</button>)}
      </div>}
      <textarea ref={input}
        aria-label="Solution code"
        autoCapitalize="off"
        autoComplete="off"
        spellCheck={false}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="code-editor block min-h-60 w-full resize-y bg-[#100d1c] p-4 text-base leading-6 text-slate-100 focus-visible:outline-offset-[-2px]"
        style={{ height, tabSize: 2 }}
      />
      </div>
    );
  }

  function handleEditorWillMount(monaco) {
    // Define a custom dark theme matching the app palette
    monaco.editor.defineTheme('midnight-violet', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'keyword', foreground: 'd4a6ff', fontStyle: 'bold' },
        { token: 'string', foreground: '9de6c8' },
        { token: 'number', foreground: 'ffd18e' },
        { token: 'comment', foreground: '9890b3', fontStyle: 'italic' },
        { token: 'identifier', foreground: 'f3efff' },
        { token: 'delimiter', foreground: 'c0b9d6' },
        { token: 'type', foreground: 'a4b4ff' },
      ],
      colors: {
        'editor.background': '#100d1c',
        'editor.foreground': '#f3efff',
        'editor.lineHighlightBackground': '#211932',
        'editorLineNumber.foreground': '#75678e',
        'editorLineNumber.activeForeground': '#e4d6ff',
        'editor.selectionBackground': '#9359e06b',
        'editorCursor.foreground': '#d4a6ff',
        'editorIndentGuide.background': '#312845',
        'editorIndentGuide.activeBackground': '#75678e',
        'scrollbarSlider.background': '#75678e40',
        'scrollbarSlider.hoverBackground': '#9890b380',
      },
    });
  }

  const options = {
    ariaLabel: 'Solution code',
    automaticLayout: true,
    fontSize: 14,
    fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', monospace",
    fontLigatures: true,
    lineHeight: 22,
    tabSize: 2,
    minimap: { enabled: false },
    scrollBeyondLastLine: false,
    smoothScrolling: true,
    cursorBlinking: 'smooth',
    cursorSmoothCaretAnimation: 'on',
    formatOnType: true,
    formatOnPaste: true,
    wordWrap: 'on',
    padding: { top: 16, bottom: 16 },
    renderLineHighlight: 'line',
    scrollbar: { verticalScrollbarSize: 6, horizontalScrollbarSize: 6 },
    overviewRulerLanes: 0,
    hideCursorInOverviewRuler: true,
  };

  return (
    <MonacoEditor
      height={height}
      language={monacoLang}
      theme="midnight-violet"
      value={value}
      onChange={(val) => onChange(val ?? '')}
      loading={<EditorLoader />}
      beforeMount={handleEditorWillMount}
      onMount={() => setEditorReady(true)}
      options={options}
    />
  );
}

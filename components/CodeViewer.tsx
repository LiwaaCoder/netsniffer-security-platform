import React, { useState, useRef } from 'react';
import { CPP_CODE_SNIPPET } from '../constants';
import { Copy, Check, ChevronRight, Hash } from 'lucide-react';

// Define code sections for navigation
const CODE_SECTIONS = [
  { name: 'Includes', line: 1, endLine: 12 },
  { name: 'RAII Socket Wrapper', line: 14, endLine: 46 },
  { name: 'Packet Parser', line: 48, endLine: 97 },
  { name: 'Main Loop', line: 99, endLine: 132 },
];

const CodeViewer: React.FC = () => {
  const [copied, setCopied] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [hoveredLine, setHoveredLine] = useState<number | null>(null);
  const codeRef = useRef<HTMLDivElement>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(CPP_CODE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const scrollToSection = (section: typeof CODE_SECTIONS[0]) => {
    setActiveSection(section.name);
    const lines = codeRef.current?.querySelectorAll('.code-line');
    if (lines && lines[section.line - 1]) {
      lines[section.line - 1].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const isLineInActiveSection = (lineNum: number) => {
    if (!activeSection) return false;
    const section = CODE_SECTIONS.find(s => s.name === activeSection);
    return section && lineNum >= section.line && lineNum <= section.endLine;
  };

  return (
    <div className="h-full flex gap-3">
      {/* Section Navigator */}
      <div className="w-48 hidden lg:flex flex-col bg-slate-900/80 border border-slate-700 rounded-lg overflow-hidden">
        <div className="p-3 border-b border-slate-700 bg-slate-800/50">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <Hash className="w-3 h-3" /> Sections
          </h3>
        </div>
        <div className="flex-1 p-2 space-y-1 overflow-y-auto">
          {CODE_SECTIONS.map((section) => (
            <button
              key={section.name}
              onClick={() => scrollToSection(section)}
              className={`w-full text-left px-3 py-2 rounded text-sm transition-all flex items-center gap-2 ${activeSection === section.name
                  ? 'bg-green-600/20 text-green-400 border border-green-600/30'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
            >
              <ChevronRight className={`w-3 h-3 transition-transform ${activeSection === section.name ? 'rotate-90' : ''}`} />
              <span className="truncate">{section.name}</span>
            </button>
          ))}
        </div>
        <div className="p-3 border-t border-slate-700 text-[10px] text-slate-500">
          {CPP_CODE_SNIPPET.split('\n').length} lines
        </div>
      </div>

      {/* Code Panel */}
      <div className="flex-1 flex flex-col bg-slate-900 border border-slate-700 rounded-lg overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-2 bg-slate-800 border-b border-slate-700">
          <div className="flex items-center gap-3">
            <div className="flex space-x-2">
              <div className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-400 transition-colors"></div>
              <div className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-400 transition-colors"></div>
              <div className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-400 transition-colors"></div>
            </div>
            <span className="text-slate-400 text-sm font-mono">main.cpp</span>
            <span className="text-[10px] px-2 py-0.5 bg-slate-700 rounded text-slate-400">C++17</span>
          </div>

          <button
            onClick={handleCopy}
            className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-all ${copied
                ? 'bg-green-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600 hover:text-white'
              }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copy Code
              </>
            )}
          </button>
        </div>

        {/* Code Content */}
        <div ref={codeRef} className="flex-1 overflow-auto p-4 font-mono text-sm leading-relaxed">
          <pre>
            <code>
              {CPP_CODE_SNIPPET.split('\n').map((line, i) => {
                const lineNum = i + 1;
                const isHovered = hoveredLine === lineNum;
                const isInSection = isLineInActiveSection(lineNum);

                return (
                  <div
                    key={i}
                    className={`code-line table-row transition-colors duration-150 ${isHovered ? 'bg-slate-800/80' : isInSection ? 'bg-green-900/20' : ''
                      }`}
                    onMouseEnter={() => setHoveredLine(lineNum)}
                    onMouseLeave={() => setHoveredLine(null)}
                  >
                    <span className={`table-cell text-right w-10 pr-4 select-none transition-colors ${isHovered ? 'text-green-400' : 'text-slate-600'
                      }`}>
                      {lineNum}
                    </span>
                    <span className="table-cell whitespace-pre-wrap break-all">
                      {processLine(line)}
                    </span>
                  </div>
                );
              })}
            </code>
          </pre>
        </div>
      </div>
    </div>
  );
};

// Enhanced syntax highlighting for C++
const processLine = (line: string): React.ReactNode => {
  // Empty line
  if (!line.trim()) return ' ';

  // Comments
  if (line.trim().startsWith('//')) {
    return <span className="text-slate-500 italic">{line}</span>;
  }

  // Section comments (the decorative ones)
  if (line.includes('====')) {
    return <span className="text-slate-600">{line}</span>;
  }

  // Preprocessor directives
  if (line.trim().startsWith('#include')) {
    const match = line.match(/(#include\s*)(<[^>]+>|"[^"]+")/);
    if (match) {
      return (
        <>
          <span className="text-purple-400 font-semibold">{match[1]}</span>
          <span className="text-orange-300">{match[2]}</span>
        </>
      );
    }
    return <span className="text-purple-400">{line}</span>;
  }

  // Tokenize and highlight
  return tokenizeAndHighlight(line);
};

const tokenizeAndHighlight = (line: string): React.ReactNode => {
  const keywords = [
    'int', 'void', 'class', 'public', 'private', 'struct', 'if', 'else',
    'return', 'while', 'for', 'const', 'true', 'false', 'try', 'catch',
    'throw', 'new', 'delete', 'nullptr', 'auto', 'using', 'namespace',
    'reinterpret_cast', 'static_cast', 'dynamic_cast', 'const_cast'
  ];

  const types = [
    'RawSocket', 'sockaddr', 'socklen_t', 'std::vector', 'std::cout',
    'std::cerr', 'std::endl', 'std::exception', 'std::runtime_error',
    'ethhdr', 'iphdr', 'tcphdr', 'in_addr', 'unsigned', 'char', 'short',
    'GoogleGenAI', 'Chat'
  ];

  const functions = [
    'socket', 'close', 'recvfrom', 'ntohs', 'htons', 'inet_ntoa',
    'process_packet', 'get', 'main', 'what', 'data', 'size'
  ];

  const macros = [
    'AF_PACKET', 'SOCK_RAW', 'ETH_P_ALL', 'ETH_P_IP', 'IPPROTO_TCP'
  ];

  // Simple token-based highlighting
  const tokens: React.ReactNode[] = [];
  let remaining = line;
  let keyIndex = 0;

  while (remaining.length > 0) {
    let matched = false;

    // String literals
    const stringMatch = remaining.match(/^("[^"]*"|'[^']*')/);
    if (stringMatch) {
      tokens.push(<span key={keyIndex++} className="text-green-400">{stringMatch[1]}</span>);
      remaining = remaining.slice(stringMatch[1].length);
      matched = true;
      continue;
    }

    // Numbers
    const numMatch = remaining.match(/^(\b\d+\b)/);
    if (numMatch) {
      tokens.push(<span key={keyIndex++} className="text-orange-400">{numMatch[1]}</span>);
      remaining = remaining.slice(numMatch[1].length);
      matched = true;
      continue;
    }

    // Identifiers and keywords
    const identMatch = remaining.match(/^([a-zA-Z_][a-zA-Z0-9_]*)/);
    if (identMatch) {
      const word = identMatch[1];
      if (keywords.includes(word)) {
        tokens.push(<span key={keyIndex++} className="text-pink-400 font-medium">{word}</span>);
      } else if (types.includes(word)) {
        tokens.push(<span key={keyIndex++} className="text-cyan-400">{word}</span>);
      } else if (functions.includes(word)) {
        tokens.push(<span key={keyIndex++} className="text-yellow-300">{word}</span>);
      } else if (macros.includes(word)) {
        tokens.push(<span key={keyIndex++} className="text-purple-300 font-semibold">{word}</span>);
      } else {
        tokens.push(<span key={keyIndex++} className="text-slate-300">{word}</span>);
      }
      remaining = remaining.slice(word.length);
      matched = true;
      continue;
    }

    // Operators and punctuation
    const opMatch = remaining.match(/^(->|<<|>>|::|&&|\|\||[{}()\[\];,.<>=+\-*&|!:])/);
    if (opMatch) {
      tokens.push(<span key={keyIndex++} className="text-slate-400">{opMatch[1]}</span>);
      remaining = remaining.slice(opMatch[1].length);
      matched = true;
      continue;
    }

    // Whitespace and other characters
    tokens.push(<span key={keyIndex++}>{remaining[0]}</span>);
    remaining = remaining.slice(1);
  }

  return <>{tokens}</>;
};

export default CodeViewer;

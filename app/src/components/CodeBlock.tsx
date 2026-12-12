import { useState } from 'react';
import { Highlight, Prism, themes } from 'prism-react-renderer';

/* Minimal grammars for languages prism-react-renderer does not bundle. */
const P = Prism as unknown as { languages: Record<string, unknown> };
if (!P.languages.bash) {
  const bash = {
    comment: { pattern: /(^|[^"'\\$])#.*/, lookbehind: true },
    string: { pattern: /"(?:\\.|[^"\\])*"|'[^']*'/, greedy: true },
    variable: /\$\{[^}]+\}|\$\w+|\$[@#?*!$0-9-]/,
    keyword: /\b(?:if|then|else|elif|fi|for|while|until|do|done|case|esac|in|function|return|export|local|set|exit|sudo)\b/,
    function: /\b(?:echo|cd|ls|cat|grep|sed|awk|curl|docker|kubectl|helm|git|terraform|ansible|aws|npm|pip|python|ssh|scp|chmod|chown|systemctl|journalctl|ps|kill|find|xargs|tail|head|sort|uniq|wc|cut|tr|jq|yq|dig|ping|nslookup|traceroute|ss|netstat|tcpdump|top|htop|df|du|free|mkdir|rm|cp|mv|touch|tar|go|make|redis-cli|psql|argocd|flux|k6|trivy|cosign|vault)\b/,
    operator: /&&|\|\||[|;&<>]=?|>>|<</,
    number: /\b\d+\b/,
    punctuation: /[{}()[\]]/,
  };
  P.languages.bash = bash;
  P.languages.sh = bash;
  P.languages.shell = bash;
  P.languages.console = bash;
}
if (!P.languages.docker) {
  const docker = {
    comment: /#.*/,
    string: { pattern: /"(?:\\.|[^"\\])*"|'[^']*'/, greedy: true },
    keyword: /^\s*(?:FROM|RUN|CMD|LABEL|EXPOSE|ENV|ADD|COPY|ENTRYPOINT|VOLUME|USER|WORKDIR|ARG|ONBUILD|STOPSIGNAL|HEALTHCHECK|SHELL|AS)\b|\bAS\b/im,
    variable: /\$\{?\w+\}?/,
  };
  P.languages.docker = docker;
  P.languages.dockerfile = docker;
}
if (!P.languages.hcl) {
  const hcl = {
    comment: /#.*|\/\/.*|\/\*[\s\S]*?\*\//,
    string: { pattern: /"(?:\\.|[^"\\])*"/, greedy: true },
    keyword: /\b(?:resource|data|variable|output|module|provider|terraform|locals|for_each|count|dynamic|backend|required_providers)\b/,
    boolean: /\b(?:true|false|null)\b/,
    number: /\b\d+(?:\.\d+)?\b/,
    property: /\b[\w-]+(?=\s*=)/,
    punctuation: /[{}[\](),.]/,
  };
  P.languages.hcl = hcl;
  P.languages.terraform = hcl;
}
if (!P.languages.ini) {
  const ini = {
    comment: /^[ \t]*[;#].*/m,
    section: { pattern: /^[ \t]*\[.*\]/m, alias: 'keyword' },
    property: /^[ \t]*[^\s=]+(?=\s*=)/m,
    string: /=.*/,
  };
  P.languages.ini = ini;
  P.languages.toml = ini;
  P.languages.promql = { function: /\b\w+(?=\()/, string: /"[^"]*"/, number: /\b\d+[smhd]?\b/, operator: /[=!~<>]+|by|without/ };
  P.languages.text = {};
  P.languages.nginx = {
    comment: /#.*/,
    keyword: /\b(?:server|location|upstream|listen|server_name|proxy_pass|root|index|return|ssl_certificate|ssl_certificate_key|gzip|include|http|events)\b/,
    string: /"[^"]*"|'[^']*'/,
    number: /\b\d+\b/,
  };
}

const LANG_LABEL: Record<string, string> = {
  bash: 'bash', sh: 'shell', python: 'python', py: 'python', js: 'javascript', javascript: 'javascript', ts: 'typescript',
  typescript: 'typescript', go: 'go', yaml: 'yaml', yml: 'yaml', json: 'json', sql: 'sql', docker: 'Dockerfile',
  dockerfile: 'Dockerfile', hcl: 'terraform', terraform: 'terraform', java: 'java', text: 'text',
};

export default function CodeBlock({ code, lang, title }: { code: string; lang: string; title?: string }) {
  const [copied, setCopied] = useState(false);
  const language = (lang || 'text').toLowerCase();
  const trimmed = code.replace(/^\n+|\s+$/g, '');
  return (
    <div className="code">
      <div className="code-head">
        <span className="code-title">{title ?? LANG_LABEL[language] ?? language}</span>
        <button className="code-copy" onClick={() => {
          navigator.clipboard?.writeText(trimmed).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1400); }).catch(() => {});
        }}>{copied ? 'Copied' : 'Copy'}</button>
      </div>
      <Highlight code={trimmed} language={P.languages[language] ? language : 'text'} theme={themes.vsDark}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={className} style={{ ...style, background: 'transparent' }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                {line.map((token, k) => <span key={k} {...getTokenProps({ token })} />)}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}

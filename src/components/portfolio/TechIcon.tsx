import {
  Atom,
  Braces,
  Code2,
  Cpu,
  FileCode,
  GitBranch,
  Github,
  Layers,
  Palette,
  Server,
  Terminal,
} from 'lucide-react';

export function TechIcon({ iconKey, className = 'w-5 h-5' }: { iconKey: string; className?: string }) {
  switch (iconKey) {
    case 'html':
      return <Code2 className={className} />;
    case 'css':
    case 'tailwind':
      return <Palette className={className} />;
    case 'js':
      return <FileCode className={className} />;
    case 'ts':
      return <Braces className={className} />;
    case 'react':
      return <Atom className={className} />;
    case 'next':
      return <Layers className={className} />;
    case 'node':
      return <Server className={className} />;
    case 'python':
      return <Terminal className={className} />;
    case 'git':
      return <GitBranch className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'ai':
    default:
      return <Cpu className={className} />;
  }
}

export interface MiniApp {
  id: string
  name: string
  url: string
  /** Brand tint used for the fallback tile. */
  color: string
  /** Favicon attempt; the UI falls back to initials when it fails. */
  icon: string
}

/**
 * Curated web mini apps. These are plain websites: MiniDock only provides the
 * window, an isolated cookie jar per app and the tab shell.
 */
export const CATALOG: MiniApp[] = [
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    color: '#10a37f',
    icon: 'https://chatgpt.com/favicon.ico'
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/',
    color: '#4285f4',
    icon: 'https://www.gstatic.com/lamda/images/gemini_favicon_f069958c85030456e93de685481c559f160ea06b.png'
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/',
    color: '#d97757',
    icon: 'https://claude.ai/favicon.ico'
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    color: '#4d6bfe',
    icon: 'https://chat.deepseek.com/favicon.ico'
  },
  {
    id: 'kimi',
    name: 'Kimi',
    url: 'https://kimi.moonshot.cn/',
    color: '#1f2329',
    icon: 'https://kimi.moonshot.cn/favicon.ico'
  },
  {
    id: 'doubao',
    name: '豆包',
    url: 'https://www.doubao.com/chat/',
    color: '#325ab4',
    icon: 'https://www.doubao.com/favicon.ico'
  },
  {
    id: 'qwen',
    name: 'Qwen',
    url: 'https://chat.qwen.ai/',
    color: '#615ced',
    icon: 'https://chat.qwen.ai/favicon.ico'
  },
  {
    id: 'yuanbao',
    name: '腾讯元宝',
    url: 'https://yuanbao.tencent.com/',
    color: '#07c160',
    icon: 'https://yuanbao.tencent.com/favicon.ico'
  },
  {
    id: 'grok',
    name: 'Grok',
    url: 'https://grok.com/',
    color: '#111111',
    icon: 'https://grok.com/favicon.ico'
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    color: '#20808d',
    icon: 'https://www.perplexity.ai/favicon.ico'
  },
  {
    id: 'copilot',
    name: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    color: '#0078d4',
    icon: 'https://copilot.microsoft.com/favicon.ico'
  },
  {
    id: 'mistral',
    name: 'Mistral',
    url: 'https://chat.mistral.ai/',
    color: '#fa520f',
    icon: 'https://chat.mistral.ai/favicon.ico'
  },
  {
    id: 'poe',
    name: 'Poe',
    url: 'https://poe.com/',
    color: '#5d5cde',
    icon: 'https://poe.com/favicon.ico'
  },
  {
    id: 'zai',
    name: 'Z.ai',
    url: 'https://chat.z.ai/',
    color: '#1a1a1a',
    icon: 'https://chat.z.ai/favicon.ico'
  },
  {
    id: 'huggingchat',
    name: 'HuggingChat',
    url: 'https://huggingface.co/chat/',
    color: '#ffcc4d',
    icon: 'https://huggingface.co/favicon.ico'
  },
  {
    id: 'v0',
    name: 'v0',
    url: 'https://v0.dev/',
    color: '#000000',
    icon: 'https://v0.dev/favicon.ico'
  }
]

export const DEFAULT_PINNED = ['chatgpt', 'gemini', 'claude', 'deepseek', 'kimi', 'doubao', 'qwen', 'grok']

export function appById(id: string): MiniApp | undefined {
  return CATALOG.find((app) => app.id === id)
}

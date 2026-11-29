import chatgptIcon from './assets/icons/chatgpt.svg'
import geminiIcon from './assets/icons/gemini.svg'
import claudeIcon from './assets/icons/claude.svg'
import deepseekIcon from './assets/icons/deepseek.svg'
import kimiIcon from './assets/icons/kimi.svg'
import doubaoIcon from './assets/icons/doubao.svg'
import qwenIcon from './assets/icons/qwen.svg'
import yuanbaoIcon from './assets/icons/yuanbao.svg'
import grokIcon from './assets/icons/grok.svg'
import perplexityIcon from './assets/icons/perplexity.svg'
import copilotIcon from './assets/icons/copilot.svg'
import mistralIcon from './assets/icons/mistral.svg'
import poeIcon from './assets/icons/poe.svg'
import zaiIcon from './assets/icons/zai.svg'
import huggingchatIcon from './assets/icons/huggingchat.svg'
import v0Icon from './assets/icons/v0.svg'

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
    icon: chatgptIcon
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/',
    color: '#4285f4',
    icon: geminiIcon
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/',
    color: '#d97757',
    icon: claudeIcon
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    url: 'https://chat.deepseek.com/',
    color: '#4d6bfe',
    icon: deepseekIcon
  },
  {
    id: 'kimi',
    name: 'Kimi',
    url: 'https://kimi.moonshot.cn/',
    color: '#1f2329',
    icon: kimiIcon
  },
  {
    id: 'doubao',
    name: '豆包',
    url: 'https://www.doubao.com/chat/',
    color: '#325ab4',
    icon: doubaoIcon
  },
  {
    id: 'qwen',
    name: 'Qwen',
    url: 'https://chat.qwen.ai/',
    color: '#615ced',
    icon: qwenIcon
  },
  {
    id: 'yuanbao',
    name: '腾讯元宝',
    url: 'https://yuanbao.tencent.com/',
    color: '#07c160',
    icon: yuanbaoIcon
  },
  {
    id: 'grok',
    name: 'Grok',
    url: 'https://grok.com/',
    color: '#111111',
    icon: grokIcon
  },
  {
    id: 'perplexity',
    name: 'Perplexity',
    url: 'https://www.perplexity.ai/',
    color: '#20808d',
    icon: perplexityIcon
  },
  {
    id: 'copilot',
    name: 'Copilot',
    url: 'https://copilot.microsoft.com/',
    color: '#0078d4',
    icon: copilotIcon
  },
  {
    id: 'mistral',
    name: 'Mistral',
    url: 'https://chat.mistral.ai/',
    color: '#fa520f',
    icon: mistralIcon
  },
  {
    id: 'poe',
    name: 'Poe',
    url: 'https://poe.com/',
    color: '#5d5cde',
    icon: poeIcon
  },
  {
    id: 'zai',
    name: 'Z.ai',
    url: 'https://chat.z.ai/',
    color: '#1a1a1a',
    icon: zaiIcon
  },
  {
    id: 'huggingchat',
    name: 'HuggingChat',
    url: 'https://huggingface.co/chat/',
    color: '#ffcc4d',
    icon: huggingchatIcon
  },
  {
    id: 'v0',
    name: 'v0',
    url: 'https://v0.dev/',
    color: '#000000',
    icon: v0Icon
  }
]

export const DEFAULT_PINNED = ['chatgpt', 'gemini', 'claude', 'deepseek', 'kimi', 'doubao', 'qwen', 'grok']

export function appById(id: string): MiniApp | undefined {
  return CATALOG.find((app) => app.id === id)
}

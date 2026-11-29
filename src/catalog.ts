import icon_radeon_cloud from './assets/icons/radeon-cloud.svg'
import icon_openai from './assets/icons/openai.svg'
import icon_gemini from './assets/icons/gemini.svg'
import icon_silicon from './assets/icons/silicon.svg'
import icon_deepseek from './assets/icons/deepseek.svg'
import icon_yi from './assets/icons/yi.svg'
import icon_zhipu from './assets/icons/zhipu.svg'
import icon_moonshot from './assets/icons/moonshot.svg'
import icon_baichuan from './assets/icons/baichuan.svg'
import icon_dashscope from './assets/icons/dashscope.svg'
import icon_stepfun from './assets/icons/stepfun.svg'
import icon_doubao from './assets/icons/doubao.svg'
import icon_cici from './assets/icons/cici.svg'
import icon_hailuo from './assets/icons/hailuo.svg'
import icon_minimax_agent from './assets/icons/minimax-agent.svg'
import icon_minimax_agent_global from './assets/icons/minimax-agent-global.svg'
import icon_ima from './assets/icons/ima.svg'
import icon_groq from './assets/icons/groq.svg'
import icon_anthropic from './assets/icons/anthropic.svg'
import icon_google from './assets/icons/google.svg'
import icon_baidu_ai_chat from './assets/icons/baidu-ai-chat.svg'
import icon_tencent_yuanbao from './assets/icons/tencent-yuanbao.svg'
import icon_sensetime_chat from './assets/icons/sensetime-chat.svg'
import icon_spark_desk from './assets/icons/spark-desk.svg'
import icon_metaso from './assets/icons/metaso.svg'
import icon_poe from './assets/icons/poe.svg'
import icon_perplexity from './assets/icons/perplexity.svg'
import icon_devv from './assets/icons/devv.svg'
import icon_tiangong_ai from './assets/icons/tiangong-ai.svg'
import icon_Felo from './assets/icons/Felo.svg'
import icon_duckduckgo from './assets/icons/duckduckgo.svg'
import icon_bolt from './assets/icons/bolt.svg'
import icon_nm from './assets/icons/nm.svg'
import icon_thinkany from './assets/icons/thinkany.svg'
import icon_github_copilot from './assets/icons/github-copilot.svg'
import icon_genspark from './assets/icons/genspark.svg'
import icon_grok from './assets/icons/grok.svg'
import icon_grok_x from './assets/icons/grok-x.svg'
import icon_qwenlm from './assets/icons/qwenlm.svg'
import icon_flowith from './assets/icons/flowith.svg'
import icon_3mintop from './assets/icons/3mintop.svg'
import icon_aistudio from './assets/icons/aistudio.svg'
import icon_xiaoyi from './assets/icons/xiaoyi.svg'
import icon_notebooklm from './assets/icons/notebooklm.svg'
import icon_coze from './assets/icons/coze.svg'
import icon_dify from './assets/icons/dify.svg'
import icon_wpslingxi from './assets/icons/wpslingxi.svg'
import icon_lechat from './assets/icons/lechat.svg'
import icon_abacus from './assets/icons/abacus.svg'
import icon_lambdachat from './assets/icons/lambdachat.svg'
import icon_monica from './assets/icons/monica.svg'
import icon_you from './assets/icons/you.svg'
import icon_zhihu from './assets/icons/zhihu.svg'
import icon_dangbei from './assets/icons/dangbei.svg'
import icon_zai from './assets/icons/zai.svg'
import icon_n8n from './assets/icons/n8n.svg'
import icon_longcat from './assets/icons/longcat.svg'
import icon_ling from './assets/icons/ling.svg'
import icon_huggingchat from './assets/icons/huggingchat.svg'
import icon_jimeng from './assets/icons/jimeng.svg'
import icon_kling from './assets/icons/kling.svg'
import icon_coze_cn from './assets/icons/coze-cn.svg'
import icon_miaoda from './assets/icons/miaoda.svg'
import icon_tingwu from './assets/icons/tingwu.svg'
import icon_ant_afu from './assets/icons/ant-afu.svg'
import icon_gamma from './assets/icons/gamma.svg'
import icon_canva from './assets/icons/canva.svg'
import icon_suno from './assets/icons/suno.svg'
import icon_napkin from './assets/icons/napkin.svg'
import icon_lovable from './assets/icons/lovable.svg'
import icon_v0 from './assets/icons/v0.svg'

export interface MiniApp {
  id: string
  name: string
  url: string
  icon?: string
  color: string
}

/** Electron MiniDock builtin catalog (71 apps, zh-CN names). */
export const CATALOG: MiniApp[] = [
  {
    id: "radeon-cloud",
    name: "AMD GPU Cloud",
    url: "https://developer.amd.com.cn/radeon/",
    icon: icon_radeon_cloud,
    color: "#5B6CFF"
  },
  {
    id: "openai",
    name: "ChatGPT",
    url: "https://chatgpt.com/",
    icon: icon_openai,
    color: "#0EA5E9"
  },
  {
    id: "gemini",
    name: "Gemini",
    url: "https://gemini.google.com/",
    icon: icon_gemini,
    color: "#10B981"
  },
  {
    id: "silicon",
    name: "SiliconFlow",
    url: "https://cloud.siliconflow.cn/playground/chat",
    icon: icon_silicon,
    color: "#F59E0B"
  },
  {
    id: "deepseek",
    name: "DeepSeek",
    url: "https://chat.deepseek.com/",
    icon: icon_deepseek,
    color: "#EF4444"
  },
  {
    id: "yi",
    name: "万智",
    url: "https://www.wanzhi.com/",
    icon: icon_yi,
    color: "#8B5CF6"
  },
  {
    id: "zhipu",
    name: "智谱清言",
    url: "https://chatglm.cn/main/alltoolsdetail",
    icon: icon_zhipu,
    color: "#EC4899"
  },
  {
    id: "moonshot",
    name: "Kimi",
    url: "https://www.kimi.com/",
    icon: icon_moonshot,
    color: "#14B8A6"
  },
  {
    id: "baichuan",
    name: "百小医",
    url: "https://ying.baichuan-ai.com/chat",
    icon: icon_baichuan,
    color: "#5B6CFF"
  },
  {
    id: "dashscope",
    name: "通义千问",
    url: "https://www.qianwen.com",
    icon: icon_dashscope,
    color: "#0EA5E9"
  },
  {
    id: "stepfun",
    name: "阶跃AI",
    url: "https://chat.stepfun.com/",
    icon: icon_stepfun,
    color: "#10B981"
  },
  {
    id: "doubao",
    name: "豆包",
    url: "https://www.doubao.com/chat/",
    icon: icon_doubao,
    color: "#F59E0B"
  },
  {
    id: "cici",
    name: "Dola",
    url: "https://www.cici.com/chat/",
    icon: icon_cici,
    color: "#EF4444"
  },
  {
    id: "hailuo",
    name: "海螺",
    url: "https://hailuoai.com/",
    icon: icon_hailuo,
    color: "#8B5CF6"
  },
  {
    id: "minimax-agent",
    name: "MiniMax Code",
    url: "https://agent.minimaxi.com/",
    icon: icon_minimax_agent,
    color: "#EC4899"
  },
  {
    id: "minimax-agent-global",
    name: "MiniMax Code 海外版",
    url: "https://agent.minimax.io/",
    icon: icon_minimax_agent_global,
    color: "#14B8A6"
  },
  {
    id: "ima",
    name: "ima",
    url: "https://ima.qq.com/",
    icon: icon_ima,
    color: "#5B6CFF"
  },
  {
    id: "groq",
    name: "Groq",
    url: "https://chat.groq.com/",
    icon: icon_groq,
    color: "#0EA5E9"
  },
  {
    id: "anthropic",
    name: "Claude",
    url: "https://claude.ai/",
    icon: icon_anthropic,
    color: "#10B981"
  },
  {
    id: "google",
    name: "Google",
    url: "https://google.com/",
    icon: icon_google,
    color: "#F59E0B"
  },
  {
    id: "baidu-ai-chat",
    name: "文心",
    url: "https://yiyan.baidu.com/",
    icon: icon_baidu_ai_chat,
    color: "#EF4444"
  },
  {
    id: "tencent-yuanbao",
    name: "腾讯元宝",
    url: "https://yuanbao.tencent.com/chat",
    icon: icon_tencent_yuanbao,
    color: "#8B5CF6"
  },
  {
    id: "sensetime-chat",
    name: "商量",
    url: "https://chat.sensetime.com/wb/chat",
    icon: icon_sensetime_chat,
    color: "#EC4899"
  },
  {
    id: "spark-desk",
    name: "讯飞星火",
    url: "https://xinghuo.xfyun.cn/desk",
    icon: icon_spark_desk,
    color: "#14B8A6"
  },
  {
    id: "metaso",
    name: "秘塔AI搜索",
    url: "https://metaso.cn/",
    icon: icon_metaso,
    color: "#5B6CFF"
  },
  {
    id: "poe",
    name: "Poe",
    url: "https://poe.com",
    icon: icon_poe,
    color: "#0EA5E9"
  },
  {
    id: "perplexity",
    name: "Perplexity",
    url: "https://www.perplexity.ai/",
    icon: icon_perplexity,
    color: "#10B981"
  },
  {
    id: "devv",
    name: "DEVV_",
    url: "https://devv.ai/",
    icon: icon_devv,
    color: "#F59E0B"
  },
  {
    id: "tiangong-ai",
    name: "天工AI",
    url: "https://www.tiangong.cn/",
    icon: icon_tiangong_ai,
    color: "#EF4444"
  },
  {
    id: "Felo",
    name: "Felo",
    url: "https://felo.ai/",
    icon: icon_Felo,
    color: "#8B5CF6"
  },
  {
    id: "duckduckgo",
    name: "DuckDuckGo",
    url: "https://duck.ai",
    icon: icon_duckduckgo,
    color: "#EC4899"
  },
  {
    id: "bolt",
    name: "bolt",
    url: "https://bolt.new/",
    icon: icon_bolt,
    color: "#14B8A6"
  },
  {
    id: "nm",
    name: "纳米AI",
    url: "https://bot.n.cn/",
    icon: icon_nm,
    color: "#5B6CFF"
  },
  {
    id: "thinkany",
    name: "ThinkAny",
    url: "https://thinkany.ai/",
    icon: icon_thinkany,
    color: "#0EA5E9"
  },
  {
    id: "github-copilot",
    name: "GitHub Copilot",
    url: "https://github.com/copilot",
    icon: icon_github_copilot,
    color: "#10B981"
  },
  {
    id: "genspark",
    name: "Genspark",
    url: "https://www.genspark.ai/",
    icon: icon_genspark,
    color: "#F59E0B"
  },
  {
    id: "grok",
    name: "Grok",
    url: "https://grok.com",
    icon: icon_grok,
    color: "#EF4444"
  },
  {
    id: "grok-x",
    name: "Grok / X",
    url: "https://x.com/i/grok",
    icon: icon_grok_x,
    color: "#8B5CF6"
  },
  {
    id: "qwenlm",
    name: "QwenChat",
    url: "https://chat.qwen.ai",
    icon: icon_qwenlm,
    color: "#EC4899"
  },
  {
    id: "flowith",
    name: "Flowith",
    url: "https://www.flowith.io/",
    icon: icon_flowith,
    color: "#14B8A6"
  },
  {
    id: "3mintop",
    name: "3MinTop",
    url: "https://3min.top",
    icon: icon_3mintop,
    color: "#5B6CFF"
  },
  {
    id: "aistudio",
    name: "AI Studio",
    url: "https://aistudio.google.com/",
    icon: icon_aistudio,
    color: "#0EA5E9"
  },
  {
    id: "xiaoyi",
    name: "小艺",
    url: "https://xiaoyi.huawei.com/chat/",
    icon: icon_xiaoyi,
    color: "#10B981"
  },
  {
    id: "notebooklm",
    name: "Gemini Notebook",
    url: "https://notebooklm.google.com/",
    icon: icon_notebooklm,
    color: "#F59E0B"
  },
  {
    id: "coze",
    name: "Coze",
    url: "https://www.coze.com/space",
    icon: icon_coze,
    color: "#EF4444"
  },
  {
    id: "dify",
    name: "Dify",
    url: "https://cloud.dify.ai/apps",
    icon: icon_dify,
    color: "#8B5CF6"
  },
  {
    id: "wpslingxi",
    name: "WPS灵犀",
    url: "https://copilot.wps.cn/",
    icon: icon_wpslingxi,
    color: "#EC4899"
  },
  {
    id: "lechat",
    name: "Mistral AI",
    url: "https://chat.mistral.ai/chat",
    icon: icon_lechat,
    color: "#14B8A6"
  },
  {
    id: "abacus",
    name: "Abacus",
    url: "https://apps.abacus.ai/chatllm",
    icon: icon_abacus,
    color: "#5B6CFF"
  },
  {
    id: "lambdachat",
    name: "Lambda Chat",
    url: "https://lambda.ai/",
    icon: icon_lambdachat,
    color: "#0EA5E9"
  },
  {
    id: "monica",
    name: "Monica",
    url: "https://monica.im/home/",
    icon: icon_monica,
    color: "#10B981"
  },
  {
    id: "you",
    name: "You",
    url: "https://you.com/",
    icon: icon_you,
    color: "#F59E0B"
  },
  {
    id: "zhihu",
    name: "知乎直答",
    url: "https://zhida.zhihu.com/",
    icon: icon_zhihu,
    color: "#EF4444"
  },
  {
    id: "dangbei",
    name: "当贝AI",
    url: "https://ai.dangbei.com/",
    icon: icon_dangbei,
    color: "#8B5CF6"
  },
  {
    id: "zai",
    name: "Z.ai",
    url: "https://chat.z.ai/",
    icon: icon_zai,
    color: "#EC4899"
  },
  {
    id: "n8n",
    name: "n8n",
    url: "https://app.n8n.cloud/",
    icon: icon_n8n,
    color: "#14B8A6"
  },
  {
    id: "longcat",
    name: "LongCat",
    url: "https://longcat.chat/",
    icon: icon_longcat,
    color: "#5B6CFF"
  },
  {
    id: "ling",
    name: "蚂蚁百灵",
    url: "https://ling.tbox.cn/chat",
    icon: icon_ling,
    color: "#0EA5E9"
  },
  {
    id: "huggingchat",
    name: "HuggingChat",
    url: "https://huggingface.co/chat/",
    icon: icon_huggingchat,
    color: "#10B981"
  },
  {
    id: "jimeng",
    name: "即梦 AI",
    url: "https://jimeng.jianying.com/",
    icon: icon_jimeng,
    color: "#F59E0B"
  },
  {
    id: "kling",
    name: "可灵 AI",
    url: "https://klingai.kuaishou.com/",
    icon: icon_kling,
    color: "#EF4444"
  },
  {
    id: "coze-cn",
    name: "扣子",
    url: "https://www.coze.cn/",
    icon: icon_coze_cn,
    color: "#8B5CF6"
  },
  {
    id: "miaoda",
    name: "秒哒",
    url: "https://www.miaoda.cn/",
    icon: icon_miaoda,
    color: "#EC4899"
  },
  {
    id: "tingwu",
    name: "通义听悟",
    url: "https://tingwu.aliyun.com/",
    icon: icon_tingwu,
    color: "#14B8A6"
  },
  {
    id: "ant-afu",
    name: "蚂蚁阿福",
    url: "https://chat.antafu.com/",
    icon: icon_ant_afu,
    color: "#5B6CFF"
  },
  {
    id: "gamma",
    name: "Gamma",
    url: "https://gamma.app/",
    icon: icon_gamma,
    color: "#0EA5E9"
  },
  {
    id: "canva",
    name: "Canva",
    url: "https://www.canva.com/",
    icon: icon_canva,
    color: "#10B981"
  },
  {
    id: "suno",
    name: "Suno",
    url: "https://suno.com/",
    icon: icon_suno,
    color: "#F59E0B"
  },
  {
    id: "napkin",
    name: "Napkin AI",
    url: "https://app.napkin.ai/",
    icon: icon_napkin,
    color: "#EF4444"
  },
  {
    id: "lovable",
    name: "Lovable",
    url: "https://lovable.dev/",
    icon: icon_lovable,
    color: "#8B5CF6"
  },
  {
    id: "v0",
    name: "v0",
    url: "https://v0.app/",
    icon: icon_v0,
    color: "#EC4899"
  },
]

export const DEFAULT_PINNED = ['openai','gemini','anthropic','deepseek','moonshot','doubao','qwenlm','grok']

export function appById(id: string): MiniApp | undefined {
  return CATALOG.find((app) => app.id === id)
}

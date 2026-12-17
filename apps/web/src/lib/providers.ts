export type ProviderId =
  | 'deepseek'
  | 'qwen'
  | 'zhipu'
  | 'moonshot'
  | 'minimax'
  | 'doubao'
  | 'openai'
  | 'custom';

export type ProviderPreset = {
  id: ProviderId;
  name: string;
  /** 列表 / 菜单里的短名 */
  shortName: string;
  baseUrl: string;
  hint: string;
  /** 品牌主色，图标底色与选中态用 */
  color: string;
};

/**
 * 常见大模型厂商的 OpenAI 兼容接口预设。
 * 不预设模型名：填写 API Key 后从接口获取或手动输入，避免模型下线导致配置失效。
 */
export const PROVIDERS: ProviderPreset[] = [
  {
    id: 'deepseek',
    name: 'DeepSeek',
    shortName: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    hint: '性价比高，中文稳定',
    color: '#4D6BFE',
  },
  {
    id: 'qwen',
    name: '通义千问',
    shortName: '千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    hint: '阿里云百炼，中文理解强',
    color: '#615CED',
  },
  {
    id: 'zhipu',
    name: '智谱 GLM',
    shortName: 'GLM',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    hint: '智谱 AI，价格友好',
    color: '#3859FF',
  },
  {
    id: 'moonshot',
    name: 'Kimi 月之暗面',
    shortName: 'Kimi',
    baseUrl: 'https://api.moonshot.cn/v1',
    hint: '长文本理解，适合长 JD',
    color: '#1F2329',
  },
  {
    id: 'minimax',
    name: 'MiniMax',
    shortName: 'MiniMax',
    baseUrl: 'https://api.minimaxi.com/v1',
    hint: 'MiniMax 开放平台',
    color: '#FF5B3A',
  },
  {
    id: 'doubao',
    name: '豆包 / 火山方舟',
    shortName: '豆包',
    baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
    hint: '火山方舟，可填接入点 ID',
    color: '#1F6FFF',
  },
  {
    id: 'openai',
    name: 'OpenAI',
    shortName: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    hint: 'OpenAI 官方接口',
    color: '#10A37F',
  },
  {
    id: 'custom',
    name: '自定义接口',
    shortName: '自定义',
    baseUrl: '',
    hint: '任意 OpenAI 兼容接口',
    color: '#6B7280',
  },
];

const HOST_MATCHERS: Array<[string, ProviderId]> = [
  ['deepseek', 'deepseek'],
  ['dashscope', 'qwen'],
  ['aliyuncs', 'qwen'],
  ['bigmodel', 'zhipu'],
  ['moonshot', 'moonshot'],
  ['minimax', 'minimax'],
  ['volces', 'doubao'],
  ['ark.cn', 'doubao'],
  ['openai.com', 'openai'],
];

export function detectProviderId(baseUrl: string): ProviderId {
  const value = (baseUrl ?? '').toLowerCase();
  if (!value) return 'custom';
  for (const [keyword, id] of HOST_MATCHERS) {
    if (value.includes(keyword)) return id;
  }
  return 'custom';
}

export function providerPreset(baseUrl: string): ProviderPreset {
  const id = detectProviderId(baseUrl);
  return PROVIDERS.find((item) => item.id === id) ?? PROVIDERS[PROVIDERS.length - 1]!;
}

/** 展示用厂商名，比如 baseUrl 为空时不要显示成「自定义模型」 */
export function providerName(baseUrl: string): string {
  if (!baseUrl.trim()) return '未配置模型';
  const preset = providerPreset(baseUrl);
  return preset.id === 'custom' ? '自定义模型' : preset.name;
}

/** 从模型名反推厂商：同一接口里可能同时出现各家的模型，图标按模型名展示更准确 */
export function providerFromModel(model: string, fallbackBaseUrl = ''): ProviderPreset {
  const value = (model ?? '').toLowerCase();
  const hits: Array<[string, ProviderId]> = [
    ['deepseek', 'deepseek'],
    ['qwen', 'qwen'],
    ['qwen3', 'qwen'],
    ['glm', 'zhipu'],
    ['chatglm', 'zhipu'],
    ['kimi', 'moonshot'],
    ['moonshot', 'moonshot'],
    ['minimax', 'minimax'],
    ['doubao', 'doubao'],
    ['ep-', 'doubao'],
    ['gpt', 'openai'],
    ['o1', 'openai'],
    ['o3', 'openai'],
    ['o4', 'openai'],
  ];
  for (const [keyword, id] of hits) {
    if (value.includes(keyword)) {
      return PROVIDERS.find((item) => item.id === id) ?? providerPreset(fallbackBaseUrl);
    }
  }
  return providerPreset(fallbackBaseUrl);
}

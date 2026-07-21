export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  speed: string;
  tag: string;
}

export const AVAILABLE_MODELS: ModelOption[] = [
  {
    id: 'llama-3.3-70b-versatile',
    name: 'Llama 3.3 70B',
    provider: 'Groq LPU',
    speed: '~340 T/s',
    tag: 'Fastest / Versatile',
  },
  {
    id: 'mixtral-8x7b-32768',
    name: 'Mixtral 8x7B',
    provider: 'Groq LPU',
    speed: '~450 T/s',
    tag: '32k High Context',
  },
  {
    id: 'gemma2-9b-it',
    name: 'Gemma 2 9B',
    provider: 'Groq LPU',
    speed: '~620 T/s',
    tag: 'Ultra High Speed',
  },
  {
    id: 'qwen-2.5-coder-32b',
    name: 'Qwen 2.5 Coder 32B',
    provider: 'Groq LPU',
    speed: '~310 T/s',
    tag: 'Code Specialist',
  },
];

export function getStoredModel(): string {
  try {
    const stored = localStorage.getItem('nerochat_model');
    if (stored && AVAILABLE_MODELS.some((m) => m.id === stored)) {
      return stored;
    }
  } catch {
    // ignore
  }
  return 'llama-3.3-70b-versatile';
}

export function setStoredModel(id: string): void {
  try {
    localStorage.setItem('nerochat_model', id);
  } catch {
    // ignore
  }
}

export function getStoredApiKey(): string {
  try {
    return localStorage.getItem('nerochat_api_key') ?? '';
  } catch {
    return '';
  }
}

export function setStoredApiKey(key: string): void {
  try {
    if (key.trim()) {
      localStorage.setItem('nerochat_api_key', key.trim());
    } else {
      localStorage.removeItem('nerochat_api_key');
    }
  } catch {
    // ignore
  }
}

export function isStoredLocalMode(): boolean {
  try {
    return localStorage.getItem('nerochat_local_mode') === 'true';
  } catch {
    return false;
  }
}

export function setStoredLocalMode(enabled: boolean): void {
  try {
    if (enabled) {
      localStorage.setItem('nerochat_local_mode', 'true');
    } else {
      localStorage.removeItem('nerochat_local_mode');
    }
  } catch {
    // ignore
  }
}

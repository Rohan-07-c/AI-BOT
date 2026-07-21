export type MessageRole = 'user' | 'assistant';

export type MessageMetrics = {
  tokensPerSec: number;
  totalTokens: number;
  latencyMs: number;
  modelName: string;
};

export type Message = {
  id: string;
  role: MessageRole;
  content: string;
  /** only present while streaming */
  streaming?: boolean;
  error?: boolean;
  metrics?: MessageMetrics;
};

export type Conversation = {
  id: string;
  title: string;
  messages: Message[];
  createdAt: number;
};

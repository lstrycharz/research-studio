export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface BuiltPrompt {
  system: string;
  messages: ChatMessage[];
}

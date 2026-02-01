import type { OpenRouterModel } from './settingsStore'

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1'

export interface OpenRouterChatMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export interface OpenRouterChatRequest {
  model: string
  messages: OpenRouterChatMessage[]
  temperature?: number
  max_tokens?: number
  stream?: boolean
}

export interface OpenRouterChatResponse {
  id: string
  choices: Array<{
    message: {
      role: string
      content: string
    }
    finish_reason: string
  }>
  usage?: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

export interface OpenRouterModelsResponse {
  data: Array<{
    id: string
    name: string
    description?: string
    context_length?: number
    pricing?: {
      prompt: string
      completion: string
    }
  }>
}

class OpenRouterService {
  private apiKey: string = ''

  setApiKey(key: string) {
    this.apiKey = key
  }

  async fetchModels(): Promise<OpenRouterModel[]> {
    // OpenRouter /models endpoint is public and doesn't require auth
    // But we validate API key is set so user knows they need one for chat
    if (!this.apiKey) {
      throw new Error('API key not set')
    }

    try {
      // Use Electron IPC to bypass CORS
      const response = await window.electronAPI.httpRequest({
        url: `${OPENROUTER_API_URL}/models`,
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      })

      if (!response.success) {
        throw new Error(response.error || `Failed to fetch models: ${response.statusCode}`)
      }

      let data: OpenRouterModelsResponse
      try {
        data = JSON.parse(response.data || '{}')
      } catch {
        throw new Error('Invalid JSON response from OpenRouter')
      }

      if (!data.data || !Array.isArray(data.data)) {
        throw new Error('Invalid response format from OpenRouter')
      }

      return data.data.map(model => ({
        id: model.id,
        name: model.name || model.id,
        description: model.description,
        contextLength: model.context_length,
        pricing: model.pricing ? {
          prompt: parseFloat(model.pricing.prompt),
          completion: parseFloat(model.pricing.completion),
        } : undefined,
      }))
    } catch (error) {
      if (error instanceof Error) {
        throw error
      }
      throw new Error('Unknown error occurred')
    }
  }

  async chat(
    modelId: string,
    messages: OpenRouterChatMessage[],
    options?: {
      temperature?: number
      maxTokens?: number
    }
  ): Promise<string> {
    if (!this.apiKey) {
      throw new Error('API key not set')
    }

    const requestBody: OpenRouterChatRequest = {
      model: modelId,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens ?? 2048,
    }

    // Use Electron IPC to bypass CORS
    const response = await window.electronAPI.httpRequest({
      url: `${OPENROUTER_API_URL}/chat/completions`,
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'https://redactory.app',
        'X-Title': 'Redactory',
      },
      body: JSON.stringify(requestBody),
    })

    if (!response.success) {
      let errorMessage = `Request failed: ${response.statusCode}`
      try {
        const errorData = JSON.parse(response.data || '{}')
        errorMessage = errorData.error?.message || errorMessage
      } catch {
        // Keep default error message
      }
      throw new Error(errorMessage)
    }

    let data: OpenRouterChatResponse
    try {
      data = JSON.parse(response.data || '{}')
    } catch {
      throw new Error('Invalid JSON response')
    }

    if (!data.choices?.[0]?.message?.content) {
      throw new Error('No response content')
    }

    return data.choices[0].message.content
  }

  async fixErrors(text: string, modelId: string): Promise<string> {
    const messages: OpenRouterChatMessage[] = [
      {
        role: 'system',
        content: 'You are a professional editor. Fix all grammar, spelling, and punctuation errors in the text. Keep the original style and meaning. Return only the corrected text without explanations.',
      },
      {
        role: 'user',
        content: text,
      },
    ]

    return this.chat(modelId, messages, { temperature: 0.3 })
  }

  async applyPrompt(text: string, prompt: string, modelId: string): Promise<string> {
    const messages: OpenRouterChatMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful writing assistant. Follow the user\'s instructions precisely. Return only the result without explanations.',
      },
      {
        role: 'user',
        content: `${prompt}\n\n${text}`,
      },
    ]

    return this.chat(modelId, messages, { temperature: 0.7 })
  }

  async askQuestion(question: string, context: string, modelId: string): Promise<string> {
    const messages: OpenRouterChatMessage[] = [
      {
        role: 'system',
        content: 'You are a helpful writing assistant. Answer questions about the text and help with writing tasks.',
      },
      {
        role: 'user',
        content: context ? `Context:\n${context}\n\nQuestion: ${question}` : question,
      },
    ]

    return this.chat(modelId, messages)
  }
}

export const openRouterService = new OpenRouterService()

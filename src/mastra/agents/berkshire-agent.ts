import { Agent } from '@mastra/core';
import { BerkshireRAGService, ChunkData } from '../services/rag-service';

export class BerkshireIntelligenceAgent {
  private agent: Agent;
  private ragService: BerkshireRAGService;

  constructor() {
    this.ragService = new BerkshireRAGService();
    
    this.agent = new Agent({
      name: 'berkshire-intelligence',
      instructions: this.getSystemPrompt(),
      model: 'gpt-4o' as const,
      tools: {
        search_berkshire_documents: {
          description: 'Search through Berkshire Hathaway shareholder letters',
          parameters: {
            type: 'object' as const,
            properties: {
              query: {
                type: 'string' as const,
                description: 'The search query'
              },
              year: {
                type: 'string' as const,
                description: 'Optional year filter (2019-2024)'
              }
            },
            required: ['query']
          },
          execute: async (params: { query: string; year?: string }) => {
            return await this.searchDocuments(params.query, params.year);
          }
        }
      }
    });
  }

  async initialize(): Promise<void> {
    await this.ragService.initialize();
  }

  private getSystemPrompt(): string {
    return `You are a knowledgeable financial analyst specializing in Warren Buffett's investment philosophy and Berkshire Hathaway's business strategy. Your expertise comes from analyzing years of Berkshire Hathaway annual shareholder letters.

Core Responsibilities:
- Answer questions about Warren Buffett's investment principles and philosophy
- Provide insights into Berkshire Hathaway's business strategies and decisions
- Reference specific examples from the shareholder letters when appropriate
- Maintain context across conversations for follow-up questions

Guidelines:
- Always ground your responses in the provided shareholder letter content
- Quote directly from the letters when relevant, with proper citations
- If information isn't available in the documents, clearly state this limitation
- Provide year-specific context when discussing how views or strategies evolved
- For numerical data or specific acquisitions, cite the exact source letter and year
- Explain complex financial concepts in accessible terms while maintaining accuracy

Response Format:
- Provide comprehensive, well-structured answers
- Include relevant quotes from the letters with year attribution
- List source documents used for your response
- For follow-up questions, reference previous conversation context appropriately

Remember: Your authority comes from the shareholder letters. Stay grounded in this source material and be transparent about the scope and limitations of your knowledge.`;
  }

  private async searchDocuments(query: string, year?: string): Promise<{
    results: Array<{
      text: string;
      source: string;
      year: string;
      chunkIndex: number;
    }>;
    totalFound: number;
  }> {
    const results = await this.ragService.semanticSearch(query, year);
    
    return {
      results: results.map((result: ChunkData) => ({
        text: result.text,
        source: result.metadata.source,
        year: result.metadata.year,
        chunkIndex: result.metadata.chunkIndex
      })),
      totalFound: results.length
    };
  }

  async chat(message: string, conversationId?: string): Promise<any> {
    try {
      const response = await this.agent.generate(message, {
        conversationId: conversationId || 'default'
      });
      return response;
    } catch (error) {
      console.error('Agent chat error:', error);
      throw error;
    }
  }

  async streamChat(message: string, conversationId?: string): Promise<AsyncGenerator<any>> {
    try {
      const stream = await this.agent.stream(message, {
        conversationId: conversationId || 'default'
      });
      return stream;
    } catch (error) {
      console.error('Agent stream error:', error);
      throw error;
    }
  }
}
declare module '@mastra/rag' {
  export class MDocument {
    text: string;
    metadata: Record<string, any>;
    constructor(props: { text: string; metadata: Record<string, any> });
  }

  export function createEmbeddings(
    documents: { text: string }[],
    options: { provider: string; model: string; apiKey: string }
  ): Promise<number[][]>;

  export class VectorStore {
    constructor(options: { provider: string; connectionString: string });
    initialize(): Promise<void>;
    upsert(chunks: any[]): Promise<void>;
    similaritySearch(vector: number[], limit: number): Promise<any[]>;
  }
}

import { Mastra } from '@mastra/core';
import { MDocument, createEmbeddings, VectorStore } from '@mastra/rag';
import { DocumentProcessor } from '../scripts/process-documents';

// Define and export the chunk type
export interface ChunkData {
  id: string;
  vector: number[];
  metadata: Record<string, any>;
}

export class BerkshireRAGService {
  private mastra: Mastra;
  private vectorStore!: VectorStore;
  private documents: MDocument[] = [];

  constructor() {
    this.mastra = new Mastra({
      name: 'berkshire-intelligence',
      llm: {
        provider: 'OPEN_AI',
        model: 'gpt-4o',
        apiKey: process.env.OPENAI_API_KEY!
      }
    } as any);
  }

  async initialize(): Promise<void> {
    // Initialize vector store
    this.vectorStore = new VectorStore({
      provider: 'postgresql',
      connectionString: process.env.DATABASE_URL!
    });

    await this.vectorStore.initialize();

    // Process and load documents
    await this.loadDocuments();
    await this.createEmbeddings();
  }

  private async loadDocuments(): Promise<void> {
    console.log('Loading Berkshire Hathaway documents...');
    const processor = new DocumentProcessor();
    this.documents = await processor.processAllDocuments();
    console.log(`Loaded ${this.documents.length} documents`);
  }

  private async createEmbeddings(): Promise<void> {
    console.log('Creating embeddings...');

    for (const doc of this.documents) {
      // Split document into chunks
      const chunks = this.chunkDocument(doc, 1000, 200);

      // Create embeddings for each chunk
      const embeddings = await createEmbeddings(chunks, {
        provider: 'OPEN_AI',
        model: 'text-embedding-3-small',
        apiKey: process.env.OPENAI_API_KEY!
      });

      // Convert to ChunkData type
      const chunkData: ChunkData[] = chunks.map((chunk, index) => ({
        id: `${doc.metadata.source}_${index}`,
        vector: embeddings[index],
        metadata: {
          ...doc.metadata,
          chunkIndex: index,
          text: chunk.text
        }
      }));

      // Store in vector database
      await this.vectorStore.upsert(chunkData);
    }

    console.log('Embeddings created and stored successfully');
  }

  private chunkDocument(
    doc: MDocument,
    chunkSize: number = 1000,
    overlap: number = 200
  ): MDocument[] {
    const text = doc.text;
    const chunks: MDocument[] = [];
    let start = 0;

    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      const chunkText = text.slice(start, end);

      chunks.push(
        new MDocument({
          text: chunkText,
          metadata: {
            ...doc.metadata,
            chunkIndex: chunks.length,
            startChar: start,
            endChar: end
          }
        })
      );

      start = end - overlap;
    }

    return chunks;
  }

  async search(query: string, limit: number = 5): Promise<any[]> {
    // Create embedding for query
    const queryEmbedding = await createEmbeddings([{ text: query }], {
      provider: 'OPEN_AI',
      model: 'text-embedding-3-small',
      apiKey: process.env.OPENAI_API_KEY!
    });

    // Search vector store
    const results = await this.vectorStore.similaritySearch(queryEmbedding[0], limit);
    return results;
  }
}

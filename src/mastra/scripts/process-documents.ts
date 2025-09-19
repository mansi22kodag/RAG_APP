import { MDocument } from '@mastra/rag';
import pdfParse from 'pdf-parse';
import fs from 'fs-extra';
import path from 'path';

export class DocumentProcessor {
  private dataDir: string;

  constructor(dataDir: string = './data') {
    this.dataDir = dataDir;
  }

  async processAllDocuments(): Promise<MDocument[]> {
    const documents: MDocument[] = [];
    const pdfFiles = await this.getPdfFiles();

    for (const pdfFile of pdfFiles) {
      console.log(`Processing: ${pdfFile}`);
      const document = await this.processPdf(pdfFile);
      if (document) {
        documents.push(document);
      }
    }

    return documents;
  }

  private async getPdfFiles(): Promise<string[]> {
    const files = await fs.readdir(this.dataDir);
    return files.filter(file => file.endsWith('.pdf'));
  }

  private async processPdf(filename: string): Promise<MDocument | null> {
    try {
      const filePath = path.join(this.dataDir, filename);
      const pdfBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(pdfBuffer);
      
      // Extract year from filename
      const year = this.extractYear(filename);
      
      return new MDocument({
        text: pdfData.text,
        metadata: {
          source: filename,
          year: year,
          type: 'berkshire_letter',
          pages: pdfData.numpages,
          title: `Berkshire Hathaway ${year} Annual Letter`
        }
      });
    } catch (error) {
      console.error(`Error processing ${filename}:`, error);
      return null;
    }
  }

  private extractYear(filename: string): string {
    const match = filename.match(/(\d{4})/);
    return match ? match[1] : 'unknown';
  }
}
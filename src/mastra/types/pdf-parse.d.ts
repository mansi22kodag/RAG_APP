declare module "pdf-parse" {
  interface PDFInfo {
    numpages: number;
    numrender: number;
    info: Record<string, any>;
    metadata: Record<string, any>;
    version: string;
  }

  interface PDFData {
    text: string;
    numpages: number;
    info?: any;
    metadata?: any;
  }

  function pdfParse(dataBuffer: Buffer): Promise<PDFData>;

  export = pdfParse;
}

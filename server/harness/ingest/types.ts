export interface ConvertedFile {
  filename: string;
  content: Buffer;
}

export type Converter = (originalName: string, input: Buffer) => Promise<ConvertedFile[]>;

export interface IngestedSource {
  originalName: string;
  outputName: string;
  outputPath: string;
  size: number;
  lineCount: number;
}

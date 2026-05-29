export interface FloatingButtonConfig {
  size: number;
  opacity: number;
  color: string;
  isDraggable: boolean;
}

export interface ScannedRecord {
  id: string;
  value: string;
  timestamp: Date;
  copied: boolean;
}

export interface AndroidCodeFile {
  name: string;
  language: string;
  path: string;
  code: string;
  description: string;
}

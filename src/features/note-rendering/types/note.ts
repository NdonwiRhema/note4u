import type { HandwritingStyleId, NoteTemplateId } from '@/lib/constants/noteTemplates';
import type { EmotionalThemeId } from '@/lib/constants/themes';

export type GenerationStatus =
  | 'pending'
  | 'reserved'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'refunded';

export type NoteImageFormat = 'png' | 'jpeg';

export interface GenerateNoteImageRequest {
  requestId: string;
  recipientName?: string | null;
  salutation?: string | null;
  messageText: string;
  closing?: string | null;
  signOff?: string | null;
  themeId: EmotionalThemeId;
  templateId: NoteTemplateId;
  fontStyleId: HandwritingStyleId;
  imageFormat: NoteImageFormat;
  width: number;
  height: number;
}

export interface GenerateNoteImageResponse {
  generationId: string;
  status: GenerationStatus;
  imageUrl: string;
  width: number;
  height: number;
  imageFormat: NoteImageFormat;
  tokenCost: number;
  tokenBalanceAfter: number;
  replayed?: boolean;
}

export interface GeneratedNoteImage extends GenerateNoteImageResponse {
  imageFile: File;
}

export interface ReserveNoteImageResponse {
  generationId: string;
  status: GenerationStatus;
  storagePath: string;
  imageUrl: string | null;
  width: number;
  height: number;
  imageFormat: NoteImageFormat;
  tokenCost: number;
  tokenBalanceAfter: number;
  replayed?: boolean;
}

export interface SavedNoteRecord {
  id: string;
  requestId: string;
  status: GenerationStatus;
  themeId: string;
  recipientName: string | null;
  salutation: string | null;
  messageText: string;
  closing: string | null;
  signOff: string | null;
  templateId: string;
  fontStyleId: string;
  storagePath: string | null;
  imageUrl: string | null;
  imageWidth: number | null;
  imageHeight: number | null;
  imageFormat: NoteImageFormat;
  tokenCost: number;
  createdAt: Date | null;
  completedAt: Date | null;
  failureCode: string | null;
}

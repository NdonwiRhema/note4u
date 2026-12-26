import {
  DEFAULT_HANDWRITING_STYLE_ID,
  DEFAULT_TEMPLATE_ID,
  type HandwritingStyleId,
  type NoteTemplateId,
} from '@/lib/constants/noteTemplates';
import type { EmotionalThemeId } from '@/lib/constants/themes';
import type { MessageOption } from '@/features/message-generation/types/message';
import type { GenerateNoteImageResponse } from '@/features/note-rendering/types/note';

export type CreationStage = 'intention' | 'options' | 'render';

export interface NoteDraftFields {
  salutation: string;
  body: string;
  closing: string;
  signOff: string;
}

export interface CreationDraftState {
  stage: CreationStage;
  recipientName: string;
  intention: string;
  themeId: EmotionalThemeId | null;
  options: MessageOption[];
  selectedOptionId: string | null;
  editedNote: NoteDraftFields;
  templateId: NoteTemplateId;
  fontStyleId: HandwritingStyleId;
  requestId: string;
  generatedNote: GenerateNoteImageResponse | null;
}

export const INITIAL_DRAFT_STATE: CreationDraftState = {
  stage: 'intention',
  recipientName: '',
  intention: '',
  themeId: null,
  options: [],
  selectedOptionId: null,
  editedNote: {
    salutation: '',
    body: '',
    closing: '',
    signOff: '',
  },
  templateId: DEFAULT_TEMPLATE_ID,
  fontStyleId: DEFAULT_HANDWRITING_STYLE_ID,
  requestId: '',
  generatedNote: null,
};

const DRAFT_STORAGE_KEY = 'nyd_creation_draft_v1';

interface PersistedDraftSlice {
  recipientName: string;
  intention: string;
  themeId: EmotionalThemeId | null;
  templateId: NoteTemplateId;
  fontStyleId: HandwritingStyleId;
}

export function loadPersistedDraft(): Partial<CreationDraftState> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<PersistedDraftSlice>;
    return {
      recipientName: typeof parsed.recipientName === 'string' ? parsed.recipientName : '',
      intention: typeof parsed.intention === 'string' ? parsed.intention : '',
      themeId: parsed.themeId ?? null,
      templateId: parsed.templateId ?? DEFAULT_TEMPLATE_ID,
      fontStyleId: parsed.fontStyleId ?? DEFAULT_HANDWRITING_STYLE_ID,
    };
  } catch {
    return {};
  }
}

export function savePersistedDraft(state: CreationDraftState): void {
  if (typeof window === 'undefined') return;
  try {
    const slice: PersistedDraftSlice = {
      recipientName: state.recipientName,
      intention: state.intention,
      themeId: state.themeId,
      templateId: state.templateId,
      fontStyleId: state.fontStyleId,
    };
    window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(slice));
  } catch {
    // Storage quota or privacy mode is non-fatal
  }
}

export function clearPersistedDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

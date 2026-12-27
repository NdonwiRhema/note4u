import { useCallback, useEffect, useReducer, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { useToast } from '@/components/feedback/ToastProvider';
import { CreationProgress } from '@/features/note-creation/components/CreationProgress';
import { IntentionStep } from '@/features/note-creation/components/IntentionStep';
import { MessageOptionsStep } from '@/features/note-creation/components/MessageOptionsStep';
import { RenderStep } from '@/features/note-creation/components/RenderStep';
import {
  clearPersistedDraft,
  INITIAL_DRAFT_STATE,
  loadPersistedDraft,
  savePersistedDraft,
  type CreationDraftState,
  type CreationStage,
  type NoteDraftFields,
} from '@/features/note-creation/types/creation';
import { useGenerateMessages } from '@/features/message-generation/hooks/useGenerateMessages';
import type { MessageOption } from '@/features/message-generation/types/message';
import { useGenerateNoteImage } from '@/features/note-rendering/hooks/useGenerateNoteImage';
import { NoteDownloadModal } from '@/features/note-rendering/components/NoteDownloadModal';
import type {
  GeneratedNoteImage,
  NoteImageFormat,
} from '@/features/note-rendering/types/note';
import { InsufficientTokensDialog } from '@/features/billing/components/InsufficientTokensDialog';
import { APP_ERROR_CODES, AppError, mapUnknownErrorMessage } from '@/lib/constants/errorCodes';
import { THEME_IDS, type EmotionalThemeId } from '@/lib/constants/themes';
import {
  NOTE_LIMITS,
  type HandwritingStyleId,
  type NoteTemplateId,
} from '@/lib/constants/noteTemplates';
import { createIdempotencyKey } from '@/lib/helpers/format';

type Action =
  | { type: 'SET_STAGE'; stage: CreationStage }
  | { type: 'SET_RECIPIENT'; value: string }
  | { type: 'SET_INTENTION'; value: string }
  | { type: 'SET_THEME'; themeId: EmotionalThemeId }
  | { type: 'SET_OPTIONS'; options: MessageOption[] }
  | { type: 'SELECT_OPTION'; option: MessageOption }
  | { type: 'SET_EDITED_NOTE'; note: NoteDraftFields }
  | { type: 'RENEW_REQUEST_ID' }
  | { type: 'SET_TEMPLATE'; templateId: NoteTemplateId }
  | { type: 'SET_FONT_STYLE'; fontStyleId: HandwritingStyleId }
  | { type: 'SET_GENERATED'; note: GeneratedNoteImage }
  | { type: 'RESET_FLOW' };

function createInitialState(themeFromQuery: EmotionalThemeId | null): CreationDraftState {
  const persisted = loadPersistedDraft();
  return {
    ...INITIAL_DRAFT_STATE,
    ...persisted,
    themeId: themeFromQuery ?? persisted.themeId ?? null,
    requestId: createIdempotencyKey(),
  };
}

function draftReducer(state: CreationDraftState, action: Action): CreationDraftState {
  switch (action.type) {
    case 'SET_STAGE':
      return { ...state, stage: action.stage };
    case 'SET_RECIPIENT':
      return { ...state, recipientName: action.value };
    case 'SET_INTENTION':
      return { ...state, intention: action.value };
    case 'SET_THEME':
      return { ...state, themeId: action.themeId };
    case 'SET_OPTIONS': {
      const first = action.options[0];
      const keepExisting =
        state.editedNote.body.trim().length > 0 && state.selectedOptionId !== null;
      return {
        ...state,
        options: action.options,
        selectedOptionId: keepExisting ? state.selectedOptionId : (first?.id ?? null),
        editedNote: keepExisting
          ? state.editedNote
          : {
              salutation: first?.salutation ?? '',
              body: first?.body ?? '',
              closing: first?.closing ?? '',
              signOff: first?.signOff ?? '',
            },
      };
    }
    case 'SELECT_OPTION':
      return {
        ...state,
        selectedOptionId: action.option.id,
        editedNote: {
          salutation: action.option.salutation ?? '',
          body: action.option.body,
          closing: action.option.closing ?? '',
          signOff: action.option.signOff ?? '',
        },
        generatedNote: null,
        requestId: createIdempotencyKey(),
      };
    case 'SET_EDITED_NOTE':
      return {
        ...state,
        editedNote: action.note,
        // Changing text invalidates the previous rendered image and mints a fresh idempotency key
        generatedNote: null,
        requestId: createIdempotencyKey(),
      };
    case 'RENEW_REQUEST_ID':
      return { ...state, requestId: createIdempotencyKey() };
    case 'SET_TEMPLATE':
      return {
        ...state,
        templateId: action.templateId,
        generatedNote: null,
        requestId: createIdempotencyKey(),
      };
    case 'SET_FONT_STYLE':
      return {
        ...state,
        fontStyleId: action.fontStyleId,
        generatedNote: null,
        requestId: createIdempotencyKey(),
      };
    case 'SET_GENERATED':
      return {
        ...state,
        generatedNote: action.note,
      };
    case 'RESET_FLOW':
      clearPersistedDraft();
      return {
        ...INITIAL_DRAFT_STATE,
        requestId: createIdempotencyKey(),
      };
    default:
      return state;
  }
}

export function CreateNotePage() {
  const { profile, user } = useAuth();
  const { pushToast } = useToast();
  const [searchParams] = useSearchParams();

  const rawTheme = searchParams.get('theme');
  const queryTheme =
    rawTheme && (THEME_IDS as readonly string[]).includes(rawTheme)
      ? (rawTheme as EmotionalThemeId)
      : null;

  const [state, dispatch] = useReducer(draftReducer, queryTheme, createInitialState);
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [topUpOpen, setTopUpOpen] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  const generateMessagesMutation = useGenerateMessages();
  const generateNoteImageMutation = useGenerateNoteImage();

  useEffect(() => {
    savePersistedDraft(state);
  }, [state]);

  const tokenBalance = profile?.tokenBalance ?? 0;

  const runMessageDrafting = useCallback(
    async (variationSeed?: string) => {
      if (!state.themeId) return;
      setAiError(null);
      dispatch({ type: 'SET_STAGE', stage: 'options' });

      try {
        const result = await generateMessagesMutation.mutateAsync({
          recipientName: state.recipientName.trim() || undefined,
          intention: state.intention,
          themeId: state.themeId,
          optionCount: 3,
          variationSeed,
        });
        dispatch({ type: 'SET_OPTIONS', options: result.options });
      } catch (error) {
        setAiError(mapUnknownErrorMessage(error, 'We could not draft your message options.'));
      }
    },
    [state.themeId, state.recipientName, state.intention, generateMessagesMutation],
  );

  const handleRenderNote = useCallback(
    async (previewElement: HTMLDivElement, imageFormat: NoteImageFormat) => {
      if (!state.themeId) return;
      if (!user) {
        setRenderError('Please sign in to save your note.');
        return;
      }
      if (tokenBalance < NOTE_LIMITS.noteImageTokenCost) {
        setTopUpOpen(true);
        return;
      }

      setRenderError(null);
      try {
        const response = await generateNoteImageMutation.mutateAsync({
          previewElement,
          request: {
            requestId: state.requestId || createIdempotencyKey(),
            recipientName: state.recipientName.trim() || null,
            salutation: state.editedNote.salutation.trim() || null,
            messageText: state.editedNote.body.trim(),
            closing: state.editedNote.closing.trim() || null,
            signOff: state.editedNote.signOff.trim() || null,
            themeId: state.themeId,
            templateId: state.templateId,
            fontStyleId: state.fontStyleId,
            imageFormat,
            width: 1600,
            height: 1600,
          },
        });
        dispatch({ type: 'SET_GENERATED', note: response });
        pushToast({
          tone: 'success',
          title: 'Your note is ready',
          description: 'Preview, download, or share your handwritten image.',
        });
      } catch (error) {
        if (error instanceof AppError && error.code === APP_ERROR_CODES.INSUFFICIENT_TOKENS) {
          setTopUpOpen(true);
          return;
        }
        if (
          error instanceof AppError &&
          (error.message.includes('reservation is no longer active') ||
            error.message.includes('request ID was already used with different content'))
        ) {
          dispatch({ type: 'RENEW_REQUEST_ID' });
        }
        setRenderError(
          mapUnknownErrorMessage(error, 'Could not export and save the note image right now.'),
        );
      }
    },
    [state, tokenBalance, generateNoteImageMutation, pushToast, user],
  );

  return (
    <div className="mx-auto max-w-[var(--container-max)] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
      <CreationProgress
        stage={state.stage}
        canVisitOptions={state.options.length > 0 || state.editedNote.body.trim().length > 0}
        canVisitRender={state.editedNote.body.trim().length >= 8}
        onNavigate={(nextStage) => dispatch({ type: 'SET_STAGE', stage: nextStage })}
      />

      <AnimatePresence mode="wait">
        {state.stage === 'intention' && (
          <IntentionStep
            key="stage-intention"
            recipientName={state.recipientName}
            intention={state.intention}
            themeId={state.themeId}
            loading={generateMessagesMutation.isPending}
            errorMessage={aiError}
            onRecipientNameChange={(value) => dispatch({ type: 'SET_RECIPIENT', value })}
            onIntentionChange={(value) => dispatch({ type: 'SET_INTENTION', value })}
            onThemeChange={(themeId) => dispatch({ type: 'SET_THEME', themeId })}
            onSubmit={() => void runMessageDrafting()}
          />
        )}

        {state.stage === 'options' && (
          <MessageOptionsStep
            key="stage-options"
            options={state.options}
            selectedOptionId={state.selectedOptionId}
            editedNote={state.editedNote}
            loading={generateMessagesMutation.isPending}
            errorMessage={aiError}
            onSelectOption={(option) => dispatch({ type: 'SELECT_OPTION', option })}
            onEditedNoteChange={(note) => dispatch({ type: 'SET_EDITED_NOTE', note })}
            onRegenerate={() => void runMessageDrafting(String(Date.now()))}
            onBack={() => dispatch({ type: 'SET_STAGE', stage: 'intention' })}
            onContinue={() => dispatch({ type: 'SET_STAGE', stage: 'render' })}
          />
        )}

        {state.stage === 'render' && (
          <RenderStep
            key="stage-render"
            recipientName={state.recipientName}
            editedNote={state.editedNote}
            templateId={state.templateId}
            fontStyleId={state.fontStyleId}
            tokenBalance={tokenBalance}
            generating={generateNoteImageMutation.isPending}
            errorMessage={renderError}
            generatedNote={state.generatedNote}
            onEditedNoteChange={(note) => dispatch({ type: 'SET_EDITED_NOTE', note })}
            onTemplateChange={(templateId) => dispatch({ type: 'SET_TEMPLATE', templateId })}
            onFontStyleChange={(fontStyleId) => dispatch({ type: 'SET_FONT_STYLE', fontStyleId })}
            onImageFormatChange={() => dispatch({ type: 'RENEW_REQUEST_ID' })}
            onGenerate={(previewElement, format) => void handleRenderNote(previewElement, format)}
            onOpenDownloadModal={() => setDownloadModalOpen(true)}
            onOpenTopUp={() => setTopUpOpen(true)}
            onBack={() => dispatch({ type: 'SET_STAGE', stage: 'options' })}
            onCreateAnother={() => dispatch({ type: 'RESET_FLOW' })}
          />
        )}
      </AnimatePresence>

      {state.generatedNote && (
        <NoteDownloadModal
          open={downloadModalOpen}
          onClose={() => setDownloadModalOpen(false)}
          imageUrl={state.generatedNote.imageUrl}
          imageFile={state.generatedNote.imageFile}
          recipientName={state.recipientName}
          width={state.generatedNote.width}
          height={state.generatedNote.height}
          imageFormat={state.generatedNote.imageFormat}
        />
      )}

      <InsufficientTokensDialog
        open={topUpOpen}
        onClose={() => setTopUpOpen(false)}
        currentBalance={tokenBalance}
        requiredTokens={NOTE_LIMITS.noteImageTokenCost}
      />
    </div>
  );
}

const { streamResponse } = require("./llmRuntime");

const MAX_WEB_SEARCHES_PER_TURN = 3;
const NO_RESEARCH = "無";
const NO_RESEARCH_REPLY = /^無[。.]?$/;
// Job workers run outside a request, so research may outlast the chat stream deadline.
const RESEARCH_DEADLINE_MS = 120_000;
const MAX_NOTES_CHARS = 12_000;

/**
 * Lets the model decide whether a conversation turn needs the web, search for
 * it, and write up what it found, as `{ notes, searches }`. `systemMessage`
 * must tell the model to answer `NO_RESEARCH` when nothing needs looking up;
 * the notes are then empty. Each search progress update goes to `onSearch`, so
 * a failed call still leaves the searches that ran; on success every search is
 * reported once more with the titles the notes cited.
 */
const researchTurn = async ({ llm, systemMessage, messages, onSearch, onReasoningDelta }) => {
  const reply = await streamResponse({
    llm,
    systemMessage,
    messages,
    tools: [],
    maxWebSearches: MAX_WEB_SEARCHES_PER_TURN,
    deadlineMs: RESEARCH_DEADLINE_MS,
    onTextDelta: () => {},
    onReasoningDelta,
    onSearch,
  });
  for (const search of reply.searches) onSearch(search);
  const notes = reply.text.trim();
  return {
    notes: NO_RESEARCH_REPLY.test(notes) ? "" : notes.slice(0, MAX_NOTES_CHARS),
    searches: reply.searches,
  };
};

module.exports = { MAX_WEB_SEARCHES_PER_TURN, NO_RESEARCH, researchTurn };

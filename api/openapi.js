const { IMAGE_API_TYPES, IMAGE_QUALITIES } = require("./_shared/imageModelConfig");
const {
  ANGLES,
  CAMERAS,
  MAX_CHARACTERS,
  MAX_PROJECT_SECONDS,
  MAX_SEGMENT_SHOTS,
  MAX_SHOT_REFERENCES,
  MAX_SHOTS,
  PROMPT_LIMIT,
  SHOT_SIZES,
} = require("./_shared/videoStoryboard");
const { BGM_TRACKS, BGM_VOLUMES } = require("./_shared/videoBgm");

const jsonObjectSchema = {
  type: "object",
  additionalProperties: true,
};

const pathParameters = (...names) =>
  names.map((name) => ({
    name,
    in: "path",
    required: true,
    schema: { type: "string" },
  }));

const requestBody = {
  required: true,
  content: {
    "application/json": {
      schema: jsonObjectSchema,
    },
  },
};

const csrfHeaderParameter = {
  name: "X-CSRF-Token",
  in: "header",
  required: true,
  schema: { type: "string" },
  description: "CSRF token returned by GET /api/auth/session.",
};

const response = (
  description,
  { contentType = "application/json", schema = jsonObjectSchema } = {}
) => ({
  description,
  content: {
    [contentType]: {
      schema,
    },
  },
});

const uploadCreateRequestSchema = {
  type: "object",
  additionalProperties: false,
  required: ["fileName", "contentType", "sizeBytes", "purpose"],
  properties: {
    fileName: {
      type: "string",
      minLength: 1,
      maxLength: 255,
      pattern: "^[^\\u0000-\\u001F\\u007F-\\u009F]+$",
      description: "Human-readable source filename; never used as a Blob path.",
    },
    contentType: {
      type: "string",
      description:
        "Allowlisted media type. Empty or application/octet-stream may be inferred from a supported document filename or a .mp3/.wav audio filename. Audio completion also checks the MP3 or WAV file header.",
    },
    sizeBytes: {
      type: "integer",
      format: "int64",
      minimum: 1,
    },
    purpose: {
      type: "string",
      enum: ["document", "image", "audio"],
    },
  },
  oneOf: [
    {
      title: "Document upload",
      properties: {
        purpose: { type: "string", enum: ["document"] },
        sizeBytes: {
          type: "integer",
          format: "int64",
          minimum: 1,
          maximum: 52428800,
        },
      },
    },
    {
      title: "Image upload",
      properties: {
        purpose: { type: "string", enum: ["image"] },
        sizeBytes: {
          type: "integer",
          format: "int64",
          minimum: 1,
          maximum: 10485760,
        },
      },
    },
    {
      title: "Audio upload",
      properties: {
        purpose: { type: "string", enum: ["audio"] },
        sizeBytes: {
          type: "integer",
          format: "int64",
          minimum: 1,
          maximum: 20971520,
        },
      },
    },
  ],
  discriminator: { propertyName: "purpose" },
};

const uploadCreateSuccessSchema = {
  type: "object",
  additionalProperties: false,
  required: ["uploadId", "status", "blobUrl", "sasToken", "expiresAt"],
  properties: {
    uploadId: { type: "string", format: "uuid" },
    status: { type: "string", enum: ["pending"] },
    blobUrl: { type: "string", format: "uri" },
    sasToken: { type: "string" },
    expiresAt: {
      type: "string",
      format: "date-time",
      description: "Expiration of the short-lived upload SAS grant.",
    },
  },
};

const uploadReadySuccessSchema = {
  type: "object",
  additionalProperties: false,
  required: ["uploadId", "status"],
  properties: {
    uploadId: { type: "string", format: "uuid" },
    status: { type: "string", enum: ["ready"] },
  },
};

const uploadErrorSchema = (codes) => ({
  type: "object",
  additionalProperties: false,
  required: ["error"],
  properties: {
    error: {
      type: "object",
      additionalProperties: false,
      required: ["code", "message"],
      properties: {
        code: { type: "string", enum: codes },
        message: { type: "string" },
      },
    },
  },
});

const uploadResponse = (description, schema) =>
  response(description, { schema });

const operation = ({
  summary,
  description,
  tags,
  deprecated = false,
  auth = true,
  body = false,
  bodySchema = jsonObjectSchema,
  csrf = false,
  successStatuses = [200],
  successContentType = "application/json",
  successSchema = jsonObjectSchema,
  parameters = [],
}) => ({
  summary,
  ...(description ? { description } : {}),
  ...(deprecated ? { deprecated: true } : {}),
  tags,
  ...(auth
    ? {
        security: [
          { sessionCookie: [] },
        ],
      }
    : {}),
  ...(body
    ? { requestBody: { ...requestBody, content: { "application/json": { schema: bodySchema } } } }
    : {}),
  ...((parameters.length > 0 || csrf)
    ? {
        parameters: [...parameters, ...(csrf ? [csrfHeaderParameter] : [])],
      }
    : {}),
  responses: {
    ...Object.fromEntries(
      successStatuses.map((status) => [
        status,
        status === 204 || status === 302 || status === 304
          ? { description: status === 302 ? "Redirect" : "No content" }
          : response(
              status === 202 ? "Accepted" : "Successful response",
              { contentType: successContentType, schema: successSchema }
            ),
      ])
    ),
    400: response("Invalid request"),
    401: response("Authentication required or invalid"),
    403: response("Insufficient permissions"),
    404: response("Resource not found"),
    429: response("Rate limit exceeded"),
    500: response("Internal server error"),
  },
});

const paths = {};

const addOperation = (path, method, config) => {
  paths[path] ||= {};
  paths[path][method] = operation(config);
};

addOperation("/api/health", "get", {
  summary: "Check API health",
  tags: ["System"],
  auth: false,
});

addOperation("/api/auth/entra/start", "get", {
  summary: "Start Entra ID sign-in",
  tags: ["Authentication"],
  auth: false,
  successStatuses: [302],
});

addOperation("/api/auth/entra/callback", "get", {
  summary: "Handle Entra ID auth-code callback",
  tags: ["Authentication"],
  auth: false,
  successStatuses: [302],
});

addOperation("/api/auth/google", "post", {
  summary: "Create Pixora session from Google credential",
  tags: ["Authentication"],
  auth: false,
  body: true,
});

addOperation("/api/auth/session", "get", {
  summary: "Get current Pixora session state",
  tags: ["Authentication"],
  auth: false,
});

addOperation("/api/auth/logout", "post", {
  summary: "Revoke current Pixora session",
  tags: ["Authentication"],
  csrf: true,
});

addOperation("/api/me", "get", {
  summary: "Get the current user profile and model policy",
  tags: ["Authentication"],
});

addOperation("/api/analyze-style", "post", {
  summary: "Analyze a visual style",
  tags: ["AI"],
  body: true,
  csrf: true,
});

addOperation("/api/blob-sas", "post", {
  summary: "Deprecated: arbitrary Blob SAS signing",
  description: "This route is retired. Use POST /api/uploads for owner-scoped staged uploads.",
  deprecated: true,
  tags: ["Storage"],
  body: true,
  csrf: true,
});

paths["/api/uploads"] = {
  post: {
    summary: "Create an owner-scoped staged upload",
    tags: ["Storage"],
    security: [{ sessionCookie: [] }],
    parameters: [csrfHeaderParameter],
    requestBody: {
      required: true,
      content: {
        "application/json": { schema: uploadCreateRequestSchema },
      },
    },
    responses: {
      201: uploadResponse("Pending upload and short-lived write grant", uploadCreateSuccessSchema),
      400: uploadResponse("Invalid upload metadata", uploadErrorSchema(["invalid_upload"])),
      401: uploadResponse("Authentication required or invalid", uploadErrorSchema(["unauthorized"])),
      403: uploadResponse("CSRF validation failed", uploadErrorSchema(["forbidden"])),
      429: uploadResponse("Rate limit exceeded", uploadErrorSchema(["rate_limited"])),
      500: uploadResponse(
        "Identity, upload record, or grant creation failed",
        uploadErrorSchema(["upload_identity_failed", "upload_create_failed"])
      ),
    },
  },
};

paths["/api/uploads/{id}/complete"] = {
  post: {
    summary: "Validate and promote an owned staged upload",
    tags: ["Storage"],
    security: [{ sessionCookie: [] }],
    parameters: [
      {
        name: "id",
        in: "path",
        required: true,
        schema: { type: "string", format: "uuid" },
      },
      csrfHeaderParameter,
    ],
    responses: {
      200: uploadResponse("Upload is ready", uploadReadySuccessSchema),
      401: uploadResponse("Authentication required or invalid", uploadErrorSchema(["unauthorized"])),
      403: uploadResponse("CSRF validation failed", uploadErrorSchema(["forbidden"])),
      404: uploadResponse("No owned upload is available", uploadErrorSchema(["upload_not_found"])),
      409: uploadResponse("Upload state changed concurrently", uploadErrorSchema(["upload_state_conflict"])),
      422: uploadResponse("Stored upload declaration is invalid", uploadErrorSchema(["upload_invalid"])),
      429: uploadResponse("Rate limit exceeded", uploadErrorSchema(["rate_limited"])),
      500: uploadResponse(
        "Identity or upload completion could not be persisted",
        uploadErrorSchema(["upload_identity_failed", "upload_completion_failed"])
      ),
      502: uploadResponse("Staged Blob validation or promotion failed", uploadErrorSchema(["upload_promotion_failed"])),
    },
  },
};

addOperation("/api/embeddings", "post", {
  summary: "Create text embeddings",
  tags: ["AI"],
  body: true,
  csrf: true,
});

for (const method of ["get", "post"]) {
  addOperation("/api/generate-filename", method, {
    summary: "Generate a filename",
    tags: ["AI"],
    body: method === "post",
    csrf: method === "post",
  });
}

addOperation("/api/generate-images", "post", {
  summary: "Queue an image generation or reference-image edit",
  description: "The tenant default chooses the model. Reference uploads must belong to the caller. All requests return an image job; no synchronous provider response is supported.",
  tags: ["AI"],
  body: true,
  csrf: true,
  successStatuses: [202],
  bodySchema: {
    type: "object",
    required: ["userScript"],
    properties: {
      userScript: { type: "string", minLength: 1 },
      stylePrompt: { type: "string" },
      styleTags: { type: "array", items: { type: "string" } },
      purpose: { type: "string" },
      imageLanguage: { type: "string" },
      aspectRatio: { type: "string" },
      imageSize: { type: "string" },
      referenceUploadId: { type: "string", format: "uuid" },
      quality: {
        type: "string", enum: IMAGE_QUALITIES,
        description: "Must be supported by the tenant default model. Only omission uses its default quality; invalid explicit values are rejected.",
      },
    },
  },
});

addOperation("/api/image-jobs/{id}", "get", {
  summary: "Get the status of an image generation job",
  tags: ["AI"],
  parameters: pathParameters("id"),
});

addOperation("/api/video-storyboard/jobs/{id}", "get", {
  summary: "Get an owned storyboard agent job",
  description: "status is queued, processing, succeeded (with result, the storyboard action's response) or failed (with error.code and error.message). progress is null until the worker starts, then { steps, step, reasoning, searches, shots, expectedShots }: steps lists the job's steps (reading, researching, thinking, writing, checking, images), step is the current one, reasoning is the analysis model's streamed reasoning summary, searches are the web searches so far as { id, status, query, sources }, shots are the finished shots so far as { title, duration, text } previews, and expectedShots is the shot count when known. Finished jobs are deleted a day after they complete.",
  tags: ["Video"],
  parameters: pathParameters("id"),
});

addOperation("/api/image-jobs/{id}/image", "get", {
  summary: "Download the result image of an owned succeeded image job",
  description: "Returns 409 until the job succeeds. Results are immutable, so the response is privately cacheable.",
  tags: ["AI"],
  parameters: pathParameters("id"),
  successContentType: "image/*",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/uploads/{id}/image", "get", {
  summary: "Download an owned ready image upload",
  description: "Returns 404 unless the caller owns a ready upload with purpose image. Ready uploads are immutable, so the response is privately cacheable.",
  tags: ["Storage"],
  parameters: pathParameters("id"),
  successContentType: "image/*",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/uploads/{id}/audio", "get", {
  summary: "Download an owned ready audio upload",
  description: "Returns 404 unless the caller owns a ready upload with purpose audio (MP3 or WAV). Ready uploads are immutable, so the response is privately cacheable.",
  tags: ["Storage"],
  parameters: pathParameters("id"),
  successContentType: "audio/*",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/video-audio/voices/{voiceId}/preview", "get", {
  summary: "Play a fixed sample sentence in a narration voice",
  description: "Synthesizes the sample with the tenant's Azure AI Speech settings on first use and caches it in Blob storage; later requests stream the cached WAV without calling Speech. Returns 404 for a voice outside the catalog and 503 when Speech is unconfigured and no cached sample exists.",
  tags: ["Video"],
  parameters: pathParameters("voiceId"),
  successContentType: "audio/wav",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/video-audio/bgm/{trackId}", "get", {
  summary: "Play a bundled background music track",
  description: `Streams one of the bundled CC0 MP3 tracks (${BGM_TRACKS.map((track) => track.id).join(", ")}). Returns 404 for any other id. Responses are cacheable forever only when v equals the track's current version from /api/me bgmTracks; otherwise the client must revalidate.`,
  tags: ["Video"],
  parameters: [...pathParameters("trackId"), { name: "v", in: "query", required: false, schema: { type: "string" } }],
  successContentType: "audio/mpeg",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/video-projects", "post", {
  summary: "Queue a storyboard as a video project",
  description: `Uses an allowed tenant video model and enforces the user's daily quota unless the user is unlimited. The storyboard (at most ${MAX_PROJECT_SECONDS} seconds) is split into segments that fit one model request; a segment closes at a shot with cut=true, at the model's per-request length, or after ${MAX_SEGMENT_SHOTS} shots. Each segment is one video job; each generated one counts against the quota. A segment that continues the same scene starts from the previous segment's last frame (image-to-video); a segment after a cut is text-to-video. An end frame requires a single segment. Image sources must be owned by the caller. With baseProjectId (an owned project the storyboard was edited from), every segment whose request is unchanged from a succeeded segment of that project — and, when chained, whose previous segment is also reused — is copied as succeeded with reused=true and reusedFromJobId set to the copied job, and does not count against the quota; only the other segments are generated. Each returned segment lists the storyboard shotIds it covers.`,
  tags: ["Video"],
  body: true,
  csrf: true,
  successStatuses: [202],
  bodySchema: {
    type: "object",
    required: ["modelKey", "storyboard", "mode"],
    properties: {
      modelKey: { type: "string" },
      storyboard: { $ref: "#/components/schemas/VideoStoryboard" },
      mode: { type: "string", enum: ["t2v", "i2v"], description: "Mode of the first segment" },
      resolution: { type: "string", enum: ["480P", "768P", "1080P"] },
      aspectRatio: { type: "string", description: "Used by text-to-video segments" },
      generateAudio: { type: "boolean" },
      sourceUploadId: { type: "string", format: "uuid" },
      sourceImageJobId: { type: "string", format: "uuid" },
      endSourceUploadId: { type: "string", format: "uuid" },
      endSourceImageJobId: { type: "string", format: "uuid" },
      baseProjectId: { type: "string", format: "uuid", description: "Owned project whose unchanged segments are reused" },
    },
  },
});

addOperation("/api/video-projects/{id}", "get", {
  summary: "Get an owned video project with the status of each segment",
  description: "Each segment includes status, shotIds and reuse provenance. After cancellation the project remains processing while submitted segments finish, then becomes cancelled. Otherwise status is failed on a segment failure, succeeded when all succeeded, processing once started, or queued. Successful multi-segment projects automatically queue one render, including projects composed entirely of reused segments. render contains the newest { renderId, status, completedAt, phase?, elapsedSeconds?, error? }, or null if none exists. While queued or processing, phase is queued, processing or retrying (queued again after a transient failure) and elapsedSeconds is the time since the render was queued, measured by the database clock. Successful renders are automatically saved to history.",
  tags: ["Video"],
  parameters: pathParameters("id"),
});

addOperation("/api/video-projects/{id}/cancel", "post", {
  summary: "Cancel the queued segments of an owned project",
  description: "Returns the updated project. Cancelled segments do not consume daily quota. Segments already being submitted or processed are not cancelled at the provider. Repeating a successful cancellation is idempotent.",
  tags: ["Video"], csrf: true, parameters: pathParameters("id"),
});
paths["/api/video-projects/{id}/cancel"].post.responses[409] = response("No queued segments remain to cancel");

addOperation("/api/video-projects/{id}/render", "post", {
  summary: "Retry rendering a finished video project",
  description: "Requires every dynamic segment to have succeeded. Queues a render job that composes the full storyboard timeline (dynamic segments, static image shots, Azure AI Speech narration, ASS subtitles, on-screen text overlays, and cut/fade transitions) and exports both MP4 and SRT. While a render is queued, processing or succeeded, the call returns that render instead of queueing another; after a failure it queues a new one. Poll GET /api/video-projects/{id} for render.status.",
  tags: ["Video"],
  csrf: true,
  parameters: pathParameters("id"),
  successStatuses: [202],
});

addOperation("/api/video-projects/{id}/subtitles", "get", {
  summary: "Download the SRT subtitles of an owned rendered video project",
  description: "Returns the UTF-8 SRT file generated during timeline rendering when narration is present. Returns 404 when the project has no subtitle track.",
  tags: ["Video"],
  parameters: pathParameters("id"),
  successContentType: "text/plain; charset=utf-8",
  successSchema: { type: "string" },
});
paths["/api/video-projects/{id}/subtitles"].get.responses[404] = response("No subtitle track exists for this project");

addOperation("/api/video-projects/{id}/retry", "post", {
  summary: "Requeue the failed segments of an owned video project",
  description: "Every failed segment is queued again as new work and counts against today's quota; succeeded segments are kept. Returns the project like GET /api/video-projects/{id}. Returns 409 when no segment failed or the project contains a cancelled segment.",
  tags: ["Video"],
  csrf: true,
  parameters: pathParameters("id"),
  successStatuses: [202],
});

addOperation("/api/video-projects/{id}/video", "get", {
  summary: "Download the finished MP4 of an owned video project",
  description: "The only segment of a single-segment project, or the succeeded render of a multi-segment project. Returns 409 until that video exists.",
  tags: ["Video"],
  parameters: pathParameters("id"),
  successContentType: "video/mp4",
  successSchema: { type: "string", format: "binary" },
});

for (const resource of ["video-projects", "video-jobs"]) {
  const path = `/api/${resource}/{id}/playback`;
  addOperation(path, "get", {
    summary: `Get a streaming URL for the caller's ${resource === "video-jobs" ? "finished segment" : "finished project"}`,
    description: "Returns a read-only Blob Storage URL valid for one hour. Use HTTP Range for playback and the separate /video route for downloading.",
    tags: ["Video"], parameters: pathParameters("id"),
    successSchema: {
      type: "object", required: ["url", "expiresAt"],
      properties: { url: { type: "string", format: "uri" }, expiresAt: { type: "string", format: "date-time" } },
    },
  });
  paths[path].get.responses[409] = response("The video is not ready");
}

addOperation("/api/video-jobs/{id}/last-frame", "post", {
  summary: "Prepare an owned image upload from the final frame of a succeeded segment",
  description: "Reuses the stored PNG or extracts it on the server. The returned uploadId can be used as sourceUploadId for the next video.",
  tags: ["Video"], csrf: true, parameters: pathParameters("id"), successStatuses: [201],
  successSchema: {
    type: "object", required: ["uploadId", "previewUrl"],
    properties: { uploadId: { type: "string", format: "uuid" }, previewUrl: { type: "string", description: "Small WebP data URL" } },
  },
});
paths["/api/video-jobs/{id}/last-frame"].post.responses[409] = response("The video is not ready");

addOperation("/api/video-jobs/{id}/video", "get", {
  summary: "Download the immutable MP4 of an owned succeeded video segment",
  tags: ["Video"],
  parameters: pathParameters("id"),
  successContentType: "video/mp4",
  successSchema: { type: "string", format: "binary" },
});

const videoSessionSnapshotSchema = {
  type: "object",
  required: ["title", "state"],
  properties: {
    title: { type: "string", maxLength: 40 },
    state: {
      type: "object",
      description: "Browser-owned snapshot of the storyboard conversation, board, composer settings and video turns; at most 2 MB of JSON (413 state_too_large).",
    },
  },
};

addOperation("/api/video-sessions", "get", {
  summary: "List the caller's video creation sessions, newest first",
  tags: ["Video"],
  parameters: [{ name: "cursor", in: "query", required: false, schema: { type: "string" } }],
});

addOperation("/api/video-sessions", "post", {
  summary: "Save a new video creation session",
  tags: ["Video"],
  body: true,
  csrf: true,
  successStatuses: [201],
  bodySchema: videoSessionSnapshotSchema,
});

addOperation("/api/video-sessions/{id}", "get", {
  summary: "Get an owned video creation session with its snapshot",
  tags: ["Video"],
  parameters: pathParameters("id"),
});

addOperation("/api/video-sessions/{id}", "put", {
  summary: "Replace the snapshot of an owned video creation session",
  description: "Optimistic: returns 409 `state_conflict` when `stateVersion` is stale.",
  tags: ["Video"],
  body: true,
  csrf: true,
  parameters: pathParameters("id"),
  bodySchema: {
    ...videoSessionSnapshotSchema,
    required: ["stateVersion", "title", "state"],
    properties: { stateVersion: { type: "integer", minimum: 1 }, ...videoSessionSnapshotSchema.properties },
  },
});
paths["/api/video-sessions/{id}"].put.responses[409] = response("The session changed in another window");

addOperation("/api/video-sessions/{id}", "delete", {
  summary: "Delete an owned video creation session",
  description: "Videos already saved to history are kept.",
  tags: ["Video"],
  csrf: true,
  successStatuses: [204],
  parameters: pathParameters("id"),
});

const imageChatSettingsSchema = {
  type: "object",
  required: ["aspectRatio", "imageLanguage", "purpose"],
  properties: {
    aspectRatio: { type: "string", example: "16:9" },
    quality: { type: "string", nullable: true, description: "Validated against the tenant image model when an image is queued; null uses its default." },
    imageLanguage: { type: "string", description: "In-image text language, or `none`." },
    purpose: { type: "string", enum: ["infographic", "freeform"] },
  },
};

addOperation("/api/image-chats", "get", {
  summary: "List the caller's image chats, newest first",
  tags: ["Image chat"],
  parameters: [{ name: "cursor", in: "query", required: false, schema: { type: "string" } }],
});

addOperation("/api/image-chats", "post", {
  summary: "Create an empty image chat",
  tags: ["Image chat"],
  body: true,
  csrf: true,
  successStatuses: [201],
  bodySchema: { type: "object", required: ["settings"], properties: { settings: imageChatSettingsSchema } },
});

addOperation("/api/image-chats/{id}", "get", {
  summary: "Get an owned image chat with its newest messages",
  tags: ["Image chat"],
  parameters: pathParameters("id"),
});

addOperation("/api/image-chats/{id}", "delete", {
  summary: "Delete an owned image chat",
  description: "Returns 409 `chat_busy` while a reply or image is still in progress. Saved history entries are kept.",
  tags: ["Image chat"],
  csrf: true,
  successStatuses: [204],
  parameters: pathParameters("id"),
});

addOperation("/api/image-chats/{id}/messages", "get", {
  summary: "Page older messages of an owned image chat",
  tags: ["Image chat"],
  parameters: [
    ...pathParameters("id"),
    { name: "before", in: "query", required: false, schema: { type: "integer", minimum: 1 } },
  ],
});

addOperation("/api/image-chats/{id}/messages", "post", {
  summary: "Send a message and stream the assistant reply",
  description: [
    "Validation and admission errors return JSON. Once accepted, the reply streams as `text/event-stream` events:",
    "`turn` (recorded user and assistant messages), `delta` ({ text }), optional `reasoning` ({ text } reasoning-summary fragment), optional `memory` ({ notes } appended to the user's chat memory),",
    "one optional `image` ({ action, jobId, sourceJobId, prompt, status }) per queued image (up to 4 per reply),",
    "optional `error` ({ code, message }), and a final `done` ({ message }). A resent `clientMessageId` replays the accepted turn without calling the model.",
    "Queued images complete in the background; poll `/api/image-jobs/{jobId}`.",
  ].join(" "),
  tags: ["Image chat"],
  body: true,
  csrf: true,
  parameters: pathParameters("id"),
  successContentType: "text/event-stream",
  successSchema: { type: "string" },
  bodySchema: {
    type: "object",
    required: ["clientMessageId", "content", "settings"],
    properties: {
      clientMessageId: { type: "string", format: "uuid" },
      content: { type: "string", minLength: 1, maxLength: 4000 },
      settings: imageChatSettingsSchema,
      style: {
        type: "object",
        nullable: true,
        required: ["prompt"],
        properties: {
          id: { type: "string", format: "uuid", nullable: true },
          name: { type: "string" },
          prompt: { type: "string" },
          tags: { type: "array", items: { type: "string" } },
        },
      },
      attachmentUploadId: { type: "string", format: "uuid", nullable: true },
      sourceJobId: { type: "string", format: "uuid", nullable: true, description: "Selected owned succeeded image version the assistant may refine." },
      maskUploadId: { type: "string", format: "uuid", nullable: true, description: "Owned PNG brush mask for `sourceJobId`; transparent pixels mark the area to edit. Limits the reply to refining that version." },
    },
  },
});

addOperation("/api/image-chats/{id}/state", "put", {
  summary: "Save the chat draft, settings and selected version",
  description: "Optimistic: returns 409 `state_conflict` with the current `chat` when `stateVersion` is stale.",
  tags: ["Image chat"],
  body: true,
  csrf: true,
  parameters: pathParameters("id"),
  bodySchema: {
    type: "object",
    required: ["stateVersion", "draft", "settings"],
    properties: {
      stateVersion: { type: "integer", minimum: 1 },
      draft: { type: "string", maxLength: 4000 },
      settings: imageChatSettingsSchema,
      selectedJobId: { type: "string", format: "uuid", nullable: true },
    },
  },
});

addOperation("/api/image-chats/{id}/turns/{turnId}/stop", "post", {
  summary: "Stop a streaming assistant reply",
  description: "Only a reply that has not queued an image can be stopped; returns { stopped }.",
  tags: ["Image chat"],
  csrf: true,
  parameters: pathParameters("id", "turnId"),
});
for (const entry of [
  paths["/api/image-chats/{id}"].delete,
  paths["/api/image-chats/{id}/messages"].post,
  paths["/api/image-chats/{id}/state"].put,
]) {
  entry.responses[409] = response("The chat is busy or its state changed");
}
paths["/api/image-chats/{id}/messages"].post.responses[503] = response("The image-chat model is not configured");

const imageChatMemorySchema = {
  type: "object",
  properties: {
    content: { type: "string", maxLength: 4000, description: "Markdown preferences and rules every image chat follows." },
    updatedAt: { type: "string", format: "date-time", nullable: true },
  },
};

addOperation("/api/image-chat-memory", "get", {
  summary: "Read the caller's image-chat memory",
  tags: ["Image chat"],
  successSchema: imageChatMemorySchema,
});

addOperation("/api/image-chat-memory", "put", {
  summary: "Replace the caller's image-chat memory",
  tags: ["Image chat"],
  body: true,
  csrf: true,
  bodySchema: { type: "object", required: ["content"], properties: { content: { type: "string", maxLength: 4000 } } },
  successSchema: imageChatMemorySchema,
});

addOperation("/api/deck-jobs", "post", {
  summary: "Confirm a deck outline or batch-edit proposal",
  description: "Queues only the current approved snapshot. The request ID deduplicates submissions; stale or busy chats return 409. Pins the tenant image model when illustrations are needed.",
  tags: ["AI"],
  bodySchema: {
    type: "object", additionalProperties: false,
    required: ["chatId", "proposalId", "requestId", "revision", "baseVersionId"],
    properties: {
      chatId: { type: "string", format: "uuid" },
      proposalId: { type: "string", format: "uuid" },
      requestId: { type: "string", format: "uuid" },
      revision: { type: "integer", minimum: 0 },
      baseVersionId: { type: ["string", "null"], format: "uuid" },
    },
  },
  csrf: true,
  successStatuses: [202],
});
paths["/api/deck-jobs"].post.responses[409] = response("Stale proposal or busy chat");

addOperation("/api/deck-chats/current", "get", {
  summary: "Read the current deck chat, its proposal, turns and versions",
  description: "Poll while a turn is processing. Each turn carries searches, its web searches so far, and progress, null until the worker starts, then { steps, step, reasoning }: steps lists the turn's planning steps (researching, reading, settings, outline or changes), step is the current one and reasoning is the model's streamed reasoning summary.",
  tags: ["AI"],
});
addOperation("/api/deck-chats/{id}", "delete", {
  summary: "Clear the current deck chat",
  description: "Deletes the chat with its turns, proposal, versions and stored decks. Returns 409 `chat_busy` while a turn or deck job is in progress.",
  tags: ["AI"],
  csrf: true,
  successStatuses: [204],
  parameters: pathParameters("id"),
});
paths["/api/deck-chats/{id}"].delete.responses[409] = response("A turn or deck job is still in progress");
addOperation("/api/deck-chats", "post", {
  summary: "Create a deck chat or replace the expected current chat",
  tags: ["AI"], csrf: true, successStatuses: [201],
  bodySchema: { type: "object", properties: { replaces: { type: "string", format: "uuid" } } },
});
for (const [action, summary, properties, required, success] of [
  ["messages", "Queue a deck chat turn", {
    requestId: { type: "string", format: "uuid" }, text: { type: "string", maxLength: 2000 },
    selection: { type: "string", format: "uuid" }, sourceUploadId: { type: "string", format: "uuid" },
    templateUploadId: { type: "string", format: "uuid", nullable: true, description: "Owned 16:9 PPTX/POTX document for styling only. Send alone to restyle the current deck or update a pending outline, null to remove from an outline." },
    regenerate: { type: "boolean" }, settings: { type: "object" },
    retryTurnId: { type: "string", format: "uuid", description: "Retry a failed turn against the same version without changing its input" },
  }, ["requestId"], 202],
  ["cancel", "Discard the current proposal", { proposalId: { type: "string", format: "uuid" } }, ["proposalId"], 200],
  ["restore", "Restore a successful version in this chat", { versionId: { type: "string", format: "uuid" } }, ["versionId"], 200],
]) {
  const path = `/api/deck-chats/{id}/${action}`;
  addOperation(path, "post", {
    summary, tags: ["AI"], body: true, csrf: true, parameters: pathParameters("id"), successStatuses: [success],
    bodySchema: {
      type: "object", required: ["revision", ...required],
      properties: { revision: { type: "integer", minimum: 0 }, ...properties },
    },
  });
  paths[path].post.responses[409] = response("Stale revision or busy chat");
}

addOperation("/api/deck-jobs/{id}", "get", {
  summary: "Get the status of a PPT Master deck generation job",
  tags: ["AI"],
  parameters: pathParameters("id"),
});

addOperation("/api/deck-jobs/{id}/download", "get", {
  summary: "Download the generated PPT Master presentation",
  tags: ["AI"],
  parameters: pathParameters("id"),
  successContentType:
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  successSchema: {
    type: "string",
    format: "binary",
  },
});

addOperation("/api/deck-jobs/{id}/slides/{slideNumber}", "get", {
  summary: "Get a slide preview (JPEG for an exported template deck, SVG otherwise)",
  tags: ["AI"],
  parameters: pathParameters("id", "slideNumber"),
  successContentType: "image/*",
  successSchema: { type: "string", format: "binary" },
});

addOperation("/api/ppt-templates", "get", {
  summary: "List the available PPT Master style and layout templates",
  tags: ["Templates"],
});

addOperation("/api/image-transform", "post", {
  summary: "Queue an owned-image transform",
  tags: ["AI"],
  body: true,
  csrf: true,
  successStatuses: [202],
  bodySchema: {
    type: "object",
    required: ["uploadId"],
    properties: {
      uploadId: { type: "string", format: "uuid" },
      mode: { type: "string", enum: ["style_transfer", "element_extract", "bg_replace", "reference_gen", "refine"] },
      maskUploadId: { type: "string", format: "uuid", description: "Owned PNG brush mask; transparent pixels mark the area to edit. Only for `refine`." },
      prompt: { type: "string" },
      aspectRatio: { type: "string" },
      imageSize: { type: "string" },
      imageLanguage: { type: "string" },
      quality: {
        type: "string", enum: IMAGE_QUALITIES,
        description: "Must be supported by the tenant default model. Omit to use its default quality.",
      },
    },
  },
});

for (const method of ["get", "post", "delete"]) {
  addOperation("/api/line-config", method, {
    summary: `${method === "get" ? "Get" : method === "post" ? "Save" : "Delete"} LINE configuration`,
    tags: ["LINE"],
    body: method === "post",
    csrf: method !== "get",
  });
}

addOperation("/api/optimize-prompt", "post", {
  summary: "Optimize an image prompt",
  tags: ["AI"],
  body: true,
  csrf: true,
});

addOperation("/api/video-storyboard", "post", {
  summary: "Queue a storyboard agent job, or inspect a video storyboard",
  description: "draft, revise and fromScript return 202 with a jobId and run in the storyboard job worker, because one analysis-model call can outlast the SWA linked backend's 45-second request limit; poll GET /api/video-storyboard/jobs/{id} for the result. The worker rechecks model access when the job runs. inspect validates synchronously and returns 200. draft, revise and fromScript use the tenant video_storyboard model, which must be a reasoning model because its reply is streamed with a reasoning summary; fromScript keeps every script verbatim unless condensed. fromScript takes either pasted script text or the uploadId of a ready document upload (DOCX, TXT or MD; other types return 415). A document becomes one shot per scene: DOCX scenes start at a heading-styled or short all-bold paragraph, TXT and MD scenes start at a # heading line, text before the first heading is the film-wide setting, and a document without headings returns 422. DOCX embedded images are stored as the caller's image uploads and attached as shot references. draft with an uploadId adapts a source document (DOCX, TXT, MD or text-based PDF; other types return 415, a PDF without text returns 422, text over 50,000 characters returns 422) into structured shots, brief becomes optional extra instructions, and only the document images the agent picks for a shot (up to 40 offered) are stored and attached. referencePreviews maps each new uploadId to a small data URL. draft without shotCount and revise without shotIds may search the web first, and when key information is missing their result is { question, request } instead of a storyboard: show the question, then send the request again with the user's answer added to brief or instruction. Every other result carries warnings and the planned segments, each with its compiled model request. Agent output that breaks storyboard rules fails the job with storyboard_agent_failed.",
  successStatuses: [200, 202],
  tags: ["Video"],
  body: true,
  csrf: true,
  bodySchema: {
    type: "object",
    required: ["action", "modelKey"],
    properties: {
      action: { type: "string", enum: ["draft", "revise", "fromScript", "inspect"] },
      modelKey: { type: "string" },
      brief: { type: "string", maxLength: 20000, description: "draft; required unless uploadId is set" },
      durationSeconds: { type: "integer", minimum: 1, maximum: MAX_PROJECT_SECONDS, description: "draft" },
      shotCount: { type: "integer", minimum: 1, maximum: MAX_SHOTS, description: "draft; set for direct generation" },
      hasStartFrame: { type: "boolean" },
      history: {
        type: "array",
        description: "draft and revise; earlier messages of this conversation, oldest first. Only the most recent ones are kept.",
        items: {
          type: "object",
          required: ["role", "text"],
          properties: { role: { type: "string", enum: ["user", "assistant"] }, text: { type: "string" } },
        },
      },
      storyboard: { $ref: "#/components/schemas/VideoStoryboard" },
      instruction: { type: "string", maxLength: 4000, description: "revise" },
      shotIds: { type: "array", minItems: 1, items: { type: "string" }, description: "revise only these shots" },
      script: { type: "string", maxLength: 50000, description: "fromScript; exclusive with uploadId" },
      uploadId: { type: "string", format: "uuid", description: "a ready document upload; fromScript (exclusive with script) or draft (source document)" },
      characters: {
        type: "array",
        maxItems: MAX_CHARACTERS,
        description: "draft and fromScript; revise and inspect read them from storyboard.global",
        items: { $ref: "#/components/schemas/VideoCharacter" },
      },
    },
  },
});

addOperation("/api/send-line-image", "post", {
  summary: "Send an image through LINE",
  tags: ["LINE"],
  body: true,
  csrf: true,
});

for (const path of ["/api/history", "/api/history/{id}"]) {
  for (const method of ["get", "post", "delete"]) {
    addOperation(path, method, {
      summary: `${method === "get" ? "List" : method === "post" ? "Save" : "Delete"} history`,
      tags: ["History"],
      body: method === "post",
      csrf: method !== "get",
      parameters: path.includes("{id}") ? pathParameters("id") : [],
    });
  }
}

addOperation("/api/styles/search", "post", {
  summary: "Search the shared style library",
  tags: ["Styles"],
  body: true,
  csrf: true,
});

addOperation("/api/styles/backfill-embeddings", "post", {
  summary: "Backfill style embeddings",
  tags: ["Styles"],
  body: true,
  csrf: true,
});

for (const path of ["/api/styles", "/api/styles/{id}", "/api/styles/{id}/{action}"]) {
  for (const method of ["get", "post", "put", "delete"]) {
    addOperation(path, method, {
      summary: `${method.toUpperCase()} style resource`,
      tags: ["Styles"],
      body: ["post", "put"].includes(method),
      csrf: method !== "get",
      parameters: pathParameters(
        ...(path.includes("{id}") ? ["id"] : []),
        ...(path.includes("{action}") ? ["action"] : [])
      ),
    });
  }
}

for (const path of ["/api/templates", "/api/templates/{id}"]) {
  for (const method of ["get", "post", "put", "delete"]) {
    addOperation(path, method, {
      summary: `${method.toUpperCase()} template resource`,
      tags: ["Templates"],
      body: ["post", "put"].includes(method),
      csrf: method !== "get",
      parameters: path.includes("{id}") ? pathParameters("id") : [],
    });
  }
}

for (const path of ["/api/management", "/api/management/{resource}", "/api/management/{resource}/{id}"]) {
  for (const method of ["get", "put", "delete"]) {
    addOperation(path, method, {
      summary: `${method.toUpperCase()} management resource`,
      tags: ["Administration"],
      body: method === "put",
      csrf: method !== "get",
      parameters: pathParameters(
        ...(path.includes("{resource}") ? ["resource"] : []),
        ...(path.includes("{id}") ? ["id"] : [])
      ),
    });
  }
}

addOperation("/api/management/video-usage", "get", {
  summary: "Report the current tenant's video usage and estimated USD cost (admin only)",
  description: "Filters use inclusive Taiwan calendar dates. Only successful provider-generated segments contribute to generatedSeconds. Cost uses the current catalog tiered pricingUsd matched by audio mode or resolution; unpriced seconds are separate from zero-cost seconds. knownOutputMinutes and narrationCharacters aggregate successful renders.",
  tags: ["Administration"],
  parameters: [
    { name: "userId", in: "query", schema: { type: "string", format: "uuid" } },
    { name: "modelKey", in: "query", schema: { type: "string" } },
    ...["from", "to"].map((name) => ({ name, in: "query", schema: { type: "string", format: "date" } })),
  ],
  successSchema: {
    type: "object",
    properties: {
      rows: { type: "array", items: {
        type: "object", properties: {
          userId: { type: "string", format: "uuid" }, displayName: { type: "string" }, email: { type: "string" },
          videoUnlimited: { type: "boolean" }, modelKey: { type: "string" }, mode: { type: "string", enum: ["t2v", "i2v"] },
          resolution: { type: "string", nullable: true },
          durationSeconds: { type: "integer" }, generateAudio: { type: "boolean" },
          usedElements: { type: "boolean", nullable: true, description: "Null when actual reference usage was not recorded." },
          jobCount: { type: "integer" }, generatedSeconds: { type: "integer" },
          pricePerSecondUsd: { type: "number", nullable: true, minimum: 0, maximum: 999999.999999 },
          estimatedCostUsd: { type: "number", nullable: true },
        },
      } },
      generatedSeconds: { type: "integer" }, unpricedSeconds: { type: "integer" }, knownCostUsd: { type: "number", nullable: true },
      renderCount: { type: "integer" }, knownOutputMinutes: { type: "number", nullable: true },
      unknownDurationCount: { type: "integer" }, narrationCharacters: { type: "integer", nullable: true },
    },
  },
});

addOperation("/api/management/speech-tests", "post", {
  summary: "Test the tenant's Azure AI Speech TTS configuration (admin only)",
  description: "Synthesizes a short zh-TW test phrase using the supplied or saved tenant Speech credentials and returns voice, audio duration, cue count, and character count.",
  tags: ["Administration"],
  body: true,
  csrf: true,
  bodySchema: {
    type: "object",
    properties: {
      speechRegion: { type: "string", nullable: true },
      speechEndpoint: { type: "string", format: "uri", nullable: true },
      speechApiKey: { type: "string", writeOnly: true },
      voice: { type: "string" },
    },
  },
});

const publicImageModelSchema = {
  type: "object",
  additionalProperties: false,
  required: ["modelKey", "label", "apiType", "supportedQualities", "defaultQuality"],
  properties: {
    modelKey: { type: "string" },
    label: { type: "string" },
    apiType: { type: "string", enum: IMAGE_API_TYPES.map(({ id }) => id) },
    supportedQualities: { type: "array", minItems: 1, items: { type: "string", enum: IMAGE_QUALITIES } },
    defaultQuality: { type: "string", enum: IMAGE_QUALITIES },
  },
};
const adminImageModelSchema = {
  ...publicImageModelSchema,
  properties: {
    ...publicImageModelSchema.properties,
    deploymentName: { type: "string" },
    endpoint: { type: "string", format: "uri" },
    hasApiKey: { type: "boolean" },
    createdAt: jsonObjectSchema,
    updatedAt: jsonObjectSchema,
  },
};
const imageModelWriteSchema = {
  type: "object",
  additionalProperties: false,
  required: ["modelKey", "label", "apiType", "deploymentName", "endpoint", "supportedQualities", "defaultQuality"],
  properties: {
    ...publicImageModelSchema.properties,
    deploymentName: { type: "string", description: "Azure deployment name; immutable after creation." },
    endpoint: { type: "string", format: "uri", description: "Azure HTTPS resource, v1 base, or v1 images/generations URL. No credentials/query/fragment." },
    apiKey: { type: "string", writeOnly: true, description: "Required for create. Omit or send empty on update to retain the encrypted key." },
  },
};
const imageCatalogSchema = {
  type: "object",
  properties: {
    models: { type: "array", items: adminImageModelSchema },
    apiTypes: { type: "array", items: jsonObjectSchema },
    qualities: { type: "array", items: { type: "string", enum: IMAGE_QUALITIES } },
  },
};
const modelPolicySchema = {
  type: "object",
  properties: {
    allowedModels: { type: "array", items: { type: "string" } },
    defaultModel: { type: "string", nullable: true, description: "Model for generate jobs." },
    defaultEditModel: { type: "string", nullable: true, description: "Model for edit jobs (refine, precise edit, transforms)." },
    updatedAt: { ...jsonObjectSchema, nullable: true },
  },
};
const queuedImageSchema = {
  type: "object",
  required: ["jobId", "status", "model"],
  properties: {
    jobId: { type: "string", format: "uuid" },
    status: { type: "string", enum: ["queued"] },
    model: { type: "string", description: "The immutable catalog key selected by the backend." },
    prompt: { type: "string" },
    aspectRatio: { type: "string" },
    mode: { type: "string" },
  },
};

for (const method of ["get", "post"]) {
  addOperation("/api/management/image-models", method, {
    summary: method === "get" ? "List tenant image models without secrets" : "Register an image model without changing tenant policy",
    tags: ["Administration"],
    body: method === "post",
    bodySchema: { ...imageModelWriteSchema, required: [...imageModelWriteSchema.required, "apiKey"] },
    csrf: method !== "get",
    successStatuses: method === "post" ? [201] : [200],
    successSchema: imageCatalogSchema,
  });
}
for (const method of ["put", "delete"]) {
  addOperation("/api/management/image-models/{id}", method, {
    summary: method === "put" ? "Update image model settings" : "Delete an unused tenant image model",
    description: "The path id is modelKey. Models referenced by policy cannot be deleted; runtime changes and deletion are blocked by active image or deck jobs.",
    tags: ["Administration"],
    body: method === "put",
    bodySchema: imageModelWriteSchema,
    csrf: true,
    parameters: pathParameters("id"),
    successSchema: imageCatalogSchema,
  });
}
addOperation("/api/management/image-model-tests", "post", {
  summary: "Explicitly queue a billed, low-quality generation test of a saved model",
  description: "Requires administrator privileges. Does not change policy or verify editing/all qualities. Poll the returned image job.",
  tags: ["Administration"],
  body: true,
  bodySchema: { type: "object", required: ["modelKey"], properties: { modelKey: { type: "string" } } },
  csrf: true,
  successStatuses: [202],
  successSchema: queuedImageSchema,
});
for (const method of ["get", "put"]) {
  addOperation("/api/management/settings", method, {
    summary: method === "get" ? "Read image model policy and public catalog" : "Set allowed, generation and edit tenant image models",
    tags: ["Administration"],
    body: method === "put",
    bodySchema: {
      type: "object", required: ["allowedModels", "defaultModel", "defaultEditModel"],
      properties: {
        allowedModels: { type: "array", minItems: 1, items: { type: "string" } },
        defaultModel: { type: "string" },
        defaultEditModel: { type: "string" },
      },
    },
    csrf: method === "put",
    successSchema: {
      type: "object",
      properties: { modelPolicy: modelPolicySchema, models: { type: "array", items: publicImageModelSchema } },
    },
  });
}
paths["/api/me"].get.responses[200] = response("Profile and public image model metadata", {
  schema: {
    type: "object",
    properties: {
      user: jsonObjectSchema,
      modelPolicy: modelPolicySchema,
      imageModels: { type: "array", items: publicImageModelSchema },
      videoSettings: {
        type: "object",
        properties: {
          dailyQuotaPerUser: { type: "integer" },
          remainingQuota: { type: ["integer", "null"], description: "null for unlimited users" },
          speechEnabled: { type: "boolean" },
          speechDefaultVoice: { type: "string" },
          speechVoices: {
            type: "array",
            items: { type: "object", properties: { id: { type: "string" }, label: { type: "string" } } },
          },
          bgmTracks: {
            type: "array",
            description: "Bundled CC0 background music the storyboard global.bgm preset may reference",
            items: {
              type: "object",
              required: ["id", "label", "mood", "scenes", "version"],
              properties: {
                id: { type: "string", enum: BGM_TRACKS.map((track) => track.id) },
                label: { type: "string" },
                mood: { type: "string" },
                scenes: { type: "string" },
                version: { type: "string", description: "Content hash; pass it as v when fetching the track" },
              },
            },
          },
        },
      },
    },
  },
});
for (const path of ["/api/generate-images", "/api/image-transform"]) {
  paths[path].post.responses[202] = response("Queued image job", { schema: queuedImageSchema });
}
paths["/api/image-jobs/{id}"].get.responses[200] = response("Owner-scoped image job status", {
  schema: {
    type: "object",
    required: ["jobId", "status", "model", "operation"],
    properties: {
      jobId: { type: "string", format: "uuid" },
      status: { type: "string", enum: ["queued", "processing", "succeeded", "failed"] },
      model: { type: "string" },
      operation: { type: "string", enum: ["generate", "edit"] },
      imageUrl: { type: "string", description: "Present only for succeeded jobs." },
      error: jsonObjectSchema,
    },
  },
});
paths["/api/history"].post.requestBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        type: "object",
        oneOf: [{ required: ["jobId", "imageUrl"] }, { required: ["videoProjectId"] }],
        properties: {
          jobId: { type: "string", format: "uuid", description: "Owned succeeded image job; the server derives the history model from this job, never current policy." },
          imageUrl: { type: "string", description: "Compressed history preview; required with jobId." },
          videoProjectId: { type: "string", format: "uuid", description: "Owned single-segment project with a finished video. Multi-segment renders are archived by the worker. The model comes from the project." },
          fullPrompt: { type: "string" },
          userScript: { type: "string" },
          stylePrompt: { type: "string" },
          styleId: { type: "string", nullable: true },
          source: { type: "string" },
        },
      },
    },
  },
};
paths["/api/history"].post.responses[201] = response("Saved image or video history");
delete paths["/api/history"].post.responses[200];
paths["/api/history"].post.responses[409] = response("The job is unfinished or the video is automatically archived");
paths["/api/deck-jobs"].post.responses[202] = response("Queued deck job", {
  schema: {
    type: "object",
    required: ["jobId", "status"],
    properties: {
      jobId: { type: "string", format: "uuid" },
      status: { type: "string", enum: ["queued"] },
      model: { type: "string", description: "Image model catalog key pinned at admission; omitted when no model is assigned." },
      createdAt: { type: "string", format: "date-time" },
    },
  },
});
paths["/api/deck-jobs/{id}"].get.responses[200] = response("Deck status including the pinned image model", {
  schema: {
    ...jsonObjectSchema,
    properties: {
      model: { type: "string", description: "The saved image model key, not the current tenant policy; omitted when unassigned." },
    },
  },
});
for (const path of [
  "/api/management/image-models", "/api/management/image-models/{id}",
  "/api/management/image-model-tests", "/api/management/settings",
  "/api/generate-images", "/api/image-transform",
]) {
  for (const entry of Object.values(paths[path])) {
    entry.responses[409] = response("Model configuration or usage conflict");
    entry.responses[503] = response("Image model is not configured");
  }
}

module.exports = {
  openapi: "3.0.3",
  info: {
    title: "Pixora API",
    version: "1.0.0",
    description: "Interactive API reference for the Pixora image generation platform.",
  },
  servers: [{ url: "/", description: "Current host" }],
  tags: [
    { name: "System" },
    { name: "Authentication" },
    { name: "AI" },
    { name: "Image chat" },
    { name: "Storage" },
    { name: "History" },
    { name: "Styles" },
    { name: "Templates" },
    { name: "LINE" },
    { name: "Administration" },
  ],
  components: {
    schemas: {
      VideoCharacter: {
        type: "object",
        required: ["id", "name", "uploadIds"],
        description: "A character or product. Kling image-to-video sends it as an element referenced by @ElementN; otherwise the name and description are written into each shot.",
        properties: {
          id: { type: "string", pattern: "^[A-Za-z0-9_-]{1,40}$" },
          name: { type: "string", maxLength: 30 },
          description: { type: "string", maxLength: 300 },
          uploadIds: {
            type: "array",
            minItems: 2,
            maxItems: 4,
            description: "Owned image uploads; the first is the frontal image.",
            items: { type: "string", format: "uuid" },
          },
          imageLabel: { type: ["string", "null"], pattern: "^Image[1-9][0-9]?$", description: "Script @ImageN this character replaces" },
        },
      },
      VideoStoryboard: {
        type: "object",
        required: ["title", "global", "shots"],
        properties: {
          title: { type: "string", maxLength: 30 },
          global: {
            type: "object",
            properties: {
              style: { type: "string", maxLength: 300 },
              lighting: { type: "string", maxLength: 300 },
              constraints: { type: "array", maxItems: 8, items: { type: "string", maxLength: 200 } },
              negative: { type: "string", maxLength: PROMPT_LIMIT },
              characters: { type: "array", maxItems: MAX_CHARACTERS, items: { $ref: "#/components/schemas/VideoCharacter" } },
              transition: { type: "string", enum: ["cut", "fade"] },
              voice: { type: "string", description: "Azure AI Speech zh-TW neural voice name" },
              subtitles: { type: "boolean", description: "Whether to burn ASS subtitles into the rendered MP4" },
              bgm: {
                description: "Background music mixed under the whole film (null = none). Narration ducks it automatically.",
                oneOf: [
                  { type: "null" },
                  {
                    type: "object",
                    additionalProperties: false,
                    required: ["source", "trackId", "volume"],
                    properties: {
                      source: { const: "preset" },
                      trackId: { type: "string", enum: BGM_TRACKS.map((track) => track.id) },
                      volume: { type: "string", enum: BGM_VOLUMES },
                    },
                  },
                  {
                    type: "object",
                    additionalProperties: false,
                    required: ["source", "uploadId", "fileName", "volume"],
                    properties: {
                      source: { const: "upload" },
                      uploadId: { type: "string", format: "uuid", description: "Owned ready upload with purpose audio" },
                      fileName: { type: "string", maxLength: 255 },
                      volume: { type: "string", enum: BGM_VOLUMES },
                    },
                  },
                ],
              },
            },
          },
          shots: {
            type: "array",
            minItems: 1,
            maxItems: MAX_SHOTS,
            description: "A shot is either dynamic (structured or script) or a static image shot (source: 'image').",
            items: {
              type: "object",
              required: ["id", "duration"],
              properties: {
                id: { type: "string", pattern: "^[A-Za-z0-9_-]{1,40}$" },
                title: { type: ["string", "null"], maxLength: 30 },
                source: { type: "string", enum: ["video", "image"] },
                uploadId: { type: ["string", "null"], format: "uuid", description: "Owned uploaded image for a static image shot (exclusive with imageJobId)" },
                imageJobId: { type: ["string", "null"], format: "uuid", description: "Owned succeeded image job for a static image shot (exclusive with uploadId)" },
                script: { type: ["string", "null"], maxLength: PROMPT_LIMIT },
                scriptOriginal: { type: ["string", "null"] },
                references: {
                  type: "array",
                  maxItems: MAX_SHOT_REFERENCES,
                  description: "Images imported with the shot's script; the agent never sees or changes them",
                  items: {
                    type: "object",
                    required: ["label", "uploadId"],
                    properties: {
                      label: { type: "string", pattern: "^Image[0-9]+$" },
                      uploadId: { type: "string", format: "uuid" },
                    },
                  },
                },
                startFrameUploadId: {
                  type: ["string", "null"],
                  format: "uuid",
                  description: "Image upload that starts this shot's segment as image-to-video; only on the first shot or a cut shot, and not together with a request start frame",
                },
                duration: { type: "integer", minimum: 1, maximum: 30 },
                cut: { type: "boolean", description: "Starts a new scene and a new text-to-video segment; ignored on the first shot" },
                shotSize: { type: ["string", "null"], enum: [...Object.keys(SHOT_SIZES), null] },
                angle: { type: ["string", "null"], enum: [...Object.keys(ANGLES), null] },
                camera: { type: ["string", "null"], enum: [...Object.keys(CAMERAS), null] },
                action: { type: ["string", "null"], maxLength: 1000 },
                environment: { type: ["string", "null"], maxLength: 500 },
                characterIds: { type: "array", items: { type: "string" }, description: "ids from global.characters" },
                narration: { type: ["string", "null"], maxLength: 400, description: "Spoken zh-TW narration synthesized via Azure AI Speech during render" },
                onScreenText: {
                  type: "array",
                  maxItems: 4,
                  description: "On-screen text overlay lines burned in during render",
                  items: { type: "string", maxLength: 80 },
                },
              },
            },
          },
        },
      },
    },
    securitySchemes: {
      sessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "pixora_session",
        description: "Opaque Pixora server session cookie.",
      },
    },
  },
  paths,
};

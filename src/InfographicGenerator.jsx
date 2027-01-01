import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from "motion/react";
import { AlertCircle, GenerateImage, Library, Loading, Plus, QuickCreate, RefineImage, Studio } from "@/components/icons";
import useAuth from './hooks/useAuth';
import useStyles from './hooks/useStyles';
import useHistory from './hooks/useHistory';
import useImageGeneration from './hooks/useImageGeneration';
import useTemplates from './hooks/useTemplates';
import useCreateWorkspace from './hooks/useCreateWorkspace';
import useImageVersions from './hooks/useImageVersions';
import useImageRefine from './hooks/useImageRefine';
import { uploadFile } from './services/storageService';
import { STYLE_TRANSFER_PURPOSE, REFERENCE_PURPOSE } from './lib/attachmentPurposes';
import { imageUrlToFile, readFileAsDataUrl } from './lib/imageFile';
import { isNearDuplicatePrompt } from './lib/promptHints';
import { DEFAULT_IMAGE_LANGUAGE } from './config';
import { getLanguageOption } from './lib/imageTextLanguage';
import { getImageModelSetupError, getImageQualityError } from './lib/imageModel';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';


import ScriptEditor from './components/create/ScriptEditor';
import ImagePreview from './components/create/ImagePreview';
import PptMasterStudio from './components/create/PptMasterStudio';
import UnifiedCreate from './components/create/UnifiedCreate';
import { availableCreateModes, CREATE_MODES } from './components/create/createModes';
import useDeckChat from './hooks/useDeckChat';
import GenerateBar from './components/create/GenerateBar';
import ExpandedCanvas from './components/create/ExpandedCanvas';
import PreciseEditor from './components/edit/PreciseEditor';
import VersionStrip from './components/create/VersionStrip';
import MobileResultView from './components/create/MobileResultView';
import { MOBILE_LAYOUT_QUERY, useMediaQuery } from './hooks/useMediaQuery';
import ImageInputs from './components/create/ImageInputs';
import StyleAnalysisPanel from './components/create/StyleAnalysisPanel';
import AssetCenter from './components/library/AssetCenter';
import AppHeader from './components/common/AppHeader';
import useImageChat from './hooks/useImageChat';
import useVideoSessions from './hooks/useVideoSessions';
import { DEFAULT_IMAGE_PURPOSE } from './lib/imagePurposes';

const loadChatWorkspace = () => import('./components/chat/ChatWorkspace');
const ChatWorkspace = lazy(loadChatWorkspace);
const loadVideoWorkspace = () => import('./components/video/VideoWorkspace');
const VideoWorkspace = lazy(loadVideoWorkspace);
const workspaceLoading = <Spinner className="m-auto size-5 text-muted-foreground" />;
const CREATE_MODE_KEY = 'genpic_create_mode';

export default function InfographicGenerator({
    initialTab = 'general',
    initialLibrarySection = 'images',
    initialLibraryViewMode = 'table',
}) {
    // --- State Management ---
    const [activeTab, setActiveTab] = useState(initialTab);

    // 風格參考圖（只用於風格分析，與內容圖分開）
    const [referencePreview, setReferencePreview] = useState(null);
    const [referenceUploadId, setReferenceUploadId] = useState(null);
    const [isUploadingStyleReference, setIsUploadingStyleReference] = useState(false);

    const [userScript, setUserScript] = useState('');
    const [optimizedPromptEn, setOptimizedPromptEn] = useState('');

    // 全域設定
    const [imageLanguage, setImageLanguage] = useState(() => {
        try { return getLanguageOption(localStorage.getItem('genpic_image_language')).id; } catch { return DEFAULT_IMAGE_LANGUAGE; }
    });

    // 風格設定相關
    const [aspectRatio, setAspectRatio] = useState('16:9');
    const [selectedImageQuality, setImageQuality] = useState();
    const [variantCount, setVariantCount] = useState(1);
    const [errorMsg, setErrorMsg] = useState('');
    const [warningMsg, setWarningMsg] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [, setIsInputFocused] = useState(false);
    const [isStyleNameTouched, setIsStyleNameTouched] = useState(false);
    const [isStyleTagsTouched, setIsStyleTagsTouched] = useState(false);
    const [appliedStyleId, setAppliedStyleId] = useState(null);
    const [savedAnalysis, setSavedAnalysis] = useState(null);
    const [showMobilePreview, setShowMobilePreview] = useState(false);
    const mobileResult = useRef(null);
    const [canvasOrigin, setCanvasOrigin] = useState(null);
    const [isPreciseEditOpen, setIsPreciseEditOpen] = useState(false);
    const isMobileLayout = useMediaQuery(MOBILE_LAYOUT_QUERY);
    const [paletteStyleTags, setPaletteStyleTags] = useState([]);
    const [imagePurpose, setImagePurpose] = useState('infographic');
    const [videoSource, setVideoSource] = useState(null);
    const [preferredCreateMode, setPreferredCreateMode] = useState(() => localStorage.getItem(CREATE_MODE_KEY));

    const handlePaletteStyleChange = (tags) => {
        setPaletteStyleTags(tags);
        // 調色盤風格改變時，清除舊的 AI 優化英文 prompt（它是在不知道調色盤的情況下優化的）
        setOptimizedPromptEn('');
    };

    const navigate = useNavigate();
    const { user, profile, isAdmin, handleLogout, isLoading, isProfileLoading, profileError, refreshProfile } = useAuth();
    const videoEnabled = Boolean(profile?.videoEnabled);
    const videoSessions = useVideoSessions({ enabled: videoEnabled });
    const createMode = preferredCreateMode === 'deck' || (preferredCreateMode === 'video' && videoEnabled)
        ? preferredCreateMode : 'image';
    const createOpen = activeTab === 'create';
    const deckChat = useDeckChat({ enabled: createOpen, poll: createOpen && createMode === 'deck' });
    const changeCreateMode = (mode) => {
        setPreferredCreateMode(mode);
        localStorage.setItem(CREATE_MODE_KEY, mode);
    };
    const openStudio = (mode) => {
        changeCreateMode(mode);
        setActiveTab('create');
    };
    const newVideo = (source = null) => {
        setVideoSource(source);
        videoSessions.startNew();
    };
    const openVideoSession = (id) => {
        openStudio('video');
        void videoSessions.open(id);
    };
    // Preload so a deployment that replaces these chunks cannot break the tabs mid-session.
    useEffect(() => {
        loadChatWorkspace().catch((error) => {
            console.error('Chat workspace preload failed:', error);
        });
    }, []);
    useEffect(() => {
        if (!videoEnabled) return;
        loadVideoWorkspace().catch((error) => {
            console.error('Video workspace preload failed:', error);
        });
    }, [videoEnabled]);
    const modelPolicy = profile?.modelPolicy || null;
    const imageModelConfig = modelPolicy?.defaultModel
        ? profile?.imageModels?.find((model) => model.modelKey === modelPolicy.defaultModel)
        : undefined;
    const imageQuality = selectedImageQuality === undefined
        ? imageModelConfig?.defaultQuality
        : selectedImageQuality;
    const modelSetupError = isProfileLoading
        ? '正在載入圖片模型設定，請稍候。'
        : profileError
            ? '無法載入圖片模型設定，請重新載入設定。'
            : getImageModelSetupError(imageModelConfig);
    const generationConfigError = modelSetupError || getImageQualityError(imageModelConfig, imageQuality);
    // Generation rechecks current settings between independently admitted jobs.
    const generationSettingsRef = useRef({ imageQuality, generationConfigError });
    useEffect(() => {
        generationSettingsRef.current = { imageQuality, generationConfigError };
    }, [imageQuality, generationConfigError]);
    const requireGenerationQuality = () => {
        const current = generationSettingsRef.current;
        if (current.generationConfigError) throw new Error(current.generationConfigError);
        return current.imageQuality;
    };
    const {
        savedStyles,
        newStyleName,
        newStyleTags,
        scope: styleScope,
        sort: styleSort,
        searchQuery: styleSearchQuery,
        isLoadingStyles,
        isSavingStyle,
        isSearching,
        styleError,
        setNewStyleName,
        setNewStyleTags,
        setScope: setStyleScope,
        setSort: setStyleSort,
        setSearchQuery: setStyleSearchQuery,
        saveStyle,
        createStyle,
        deleteStyle,
        searchStyles,
        deleteStyles,
        publishStyle,
        unpublishStyle,
        copyStyle,
        markStyleUsed,
        updateStyle,
    } = useStyles({ user });
    const [mobileHeaderActions, setMobileHeaderActions] = useState(null);
    const imageChat = useImageChat({
        enabled: createOpen,
        initialSettings: {
            aspectRatio: '16:9',
            quality: null,
            imageLanguage,
            purpose: DEFAULT_IMAGE_PURPOSE,
        },
    });
    const imageStart = createOpen && createMode === 'image' && !imageChat.chat && !imageChat.isLoadingChat;
    const historyView = activeTab === 'library' ? 'library'
        : imageStart || (createOpen && createMode === 'video') ? createMode : null;
    const {
        historyItems, historyLoading, historyError, refreshHistory,
        saveHistoryItem, saveVideoHistoryItem, deleteHistoryItem, deleteHistoryItems,
    } = useHistory({ user, view: historyView });
    const {
        templates,
        isLoading: templatesLoading,
        loadError: templatesError,
        saveTemplate,
        updateTemplate,
        removeTemplate,
        removeTemplates,
    } = useTemplates({ user });

    const {
        analyzedStyle, analysisResultData, generatedFilename,
        isAnalyzing, isGenerating, analysisPhase, generationStatus,
        analyzeStyle, generateImage, transformImage, cancelGeneration, clearStyle,
        setAnalyzedStyle, setAnalysisResultData
    } = useImageGeneration();
    const isStyleSaved = Boolean(analysisResultData?.styleId || (savedAnalysis && savedAnalysis === analysisResultData));

    const imageVersions = useImageVersions();
    const { activeVersion } = imageVersions;
    const generatedImage = activeVersion?.imageUrl || null;
    const workspace = useCreateWorkspace({
        generateImage,
        transformImage,
        saveHistoryItem,
        onImageCreated: imageVersions.startChain,
    });
    const { refine, isRefining, refineError, clearRefineError } = useImageRefine({
        versions: imageVersions,
        transformImage,
        saveHistoryItem,
    });

    // --- Core Logic Functions ---

    const handleAttachFile = async (file) => {
        try {
            await workspace.attachFile(file);
            setOptimizedPromptEn('');
            setErrorMsg('');
        } catch (err) {
            console.error('Attachment upload failed:', err);
            setErrorMsg(`內容圖上傳失敗：${err.message || '請稍後再試'}`);
        }
    };

    const handleAttachCurrentResult = async () => {
        try {
            await workspace.attachImageUrl(generatedImage);
            setOptimizedPromptEn('');
            setErrorMsg('');
        } catch (err) {
            console.error('Attaching current result failed:', err);
            setErrorMsg(`無法使用目前結果：${err.message || '請下載後再上傳'}`);
        }
    };

    const handleClearAttachment = () => {
        workspace.clearAttachment();
        setOptimizedPromptEn('');
    };

    const handleAttachmentPurposeChange = (purposeId) => {
        workspace.setPurpose(purposeId);
        setOptimizedPromptEn('');
    };

    const handleUseStyleTransfer = () => {
        handleAttachmentPurposeChange(
            workspace.purpose.id === STYLE_TRANSFER_PURPOSE ? REFERENCE_PURPOSE : STYLE_TRANSFER_PURPOSE
        );
    };

    const handleStyleReferenceUpload = async (file) => {
        if (file.size > 10 * 1024 * 1024) { setErrorMsg("圖片過大，請上傳小於 10MB 的圖片。"); return; }
        try {
            setIsUploadingStyleReference(true);
            const uploadResult = await uploadFile(file, "image");
            if (!uploadResult?.uploadId) throw new Error('無法完成圖片上傳，請確認已登入');
            const previewUrl = await readFileAsDataUrl(file);
            setReferencePreview(previewUrl);
            setReferenceUploadId(uploadResult.uploadId);
            setErrorMsg('');
        } catch (err) {
            console.error("Style reference upload failed:", err);
            setErrorMsg(`風格參考圖上傳失敗：${err.message || "請稍後再試"}`);
        } finally {
            setIsUploadingStyleReference(false);
        }
    };

    const handleStyleReferenceCurrentResult = async () => {
        try {
            await handleStyleReferenceUpload(await imageUrlToFile(generatedImage, `pixora-style-${Date.now()}`));
        } catch (err) {
            console.error('Using current result as style reference failed:', err);
            setErrorMsg(`無法使用目前結果：${err.message || '請下載後再上傳'}`);
        }
    };

    const handleClearStyleReference = () => {
        setReferencePreview(null);
        setReferenceUploadId(null);
        clearStyle();
        setAppliedStyleId(null);
        setOptimizedPromptEn('');
    };
    const analyzeImageStyle = async () => {
        try {
            const analysisResult = await analyzeStyle({ referenceUploadId });
            setAppliedStyleId(null);
            const tags = Array.isArray(analysisResult.suggested_tags) ? analysisResult.suggested_tags : [];
            const autoStyleName = String(analysisResult.style_name || tags[0] || '未命名風格');
            const shouldSetName = !isStyleNameTouched;
            const shouldSetTags = !isStyleTagsTouched;
            const finalStyleName = shouldSetName ? autoStyleName : newStyleName.trim();
            if (shouldSetName) setNewStyleName(autoStyleName);
            if (shouldSetTags) setNewStyleTags(tags.join(', '));
            setAnalysisResultData({ ...analysisResult, style_name: finalStyleName });
            if (analysisResult.embedding_error) { setWarningMsg('向量產生失敗，已略過風格向量寫入。'); } else { setWarningMsg(''); }
            setErrorMsg('');
        } catch (err) {
            console.error("Analysis Failed:", err);
            setErrorMsg(err.message || "圖片分析失敗，請確認 API 是否啟用。");
            setWarningMsg('');
        }
    };

    const saveCurrentStyle = async () => {
        try {
            const saved = await saveStyle({ analyzedStyle, analysisResultData, referencePreview });
            if (!saved) return;
            setSavedAnalysis(analysisResultData);
            alert('風格已儲存！');
            setErrorMsg('');
            setIsStyleNameTouched(false);
            setIsStyleTagsTouched(false);
        } catch (err) {
            console.error("Save style failed:", err);
            setErrorMsg(err.message || "儲存風格失敗");
        }
    };

    const deleteSavedStyle = async (id, e) => {
        if (e) e.stopPropagation();
        if (!user || !confirm('確定要刪除此風格收藏嗎？')) return;
        try { await deleteStyle(id); } catch (err) { console.error("Delete style failed:", err); }
    };

    const applySavedStyle = (styleData) => {
        setAnalyzedStyle(styleData.prompt);
        setAnalysisResultData({ style_prompt: styleData.prompt, style_description_zh: styleData.description, suggested_tags: styleData.tags, styleId: styleData.id });
        setNewStyleName(styleData.name || '');
        setNewStyleTags((styleData.tags || []).join(', '));
        setAppliedStyleId(styleData.id || null);
        setIsStyleNameTouched(true);
        setIsStyleTagsTouched(true);
        // 不再跳頁 — 讓使用者留在目前位置
    };

    const handleStyleNameChange = (value) => { setNewStyleName(value); setIsStyleNameTouched(true); };
    const handleStyleTagsChange = (value) => { setNewStyleTags(value); setIsStyleTagsTouched(true); };
    const handleClearStyle = () => { clearStyle(); setNewStyleName(''); setNewStyleTags(''); setAppliedStyleId(null); setIsStyleNameTouched(false); setIsStyleTagsTouched(false); };

    const handlePublishStyle = async (id) => {
        try {
            await publishStyle(id);
            return true;
        } catch (err) {
            console.error("Publish style failed:", err);
            setErrorMsg(err.message || "共享風格失敗");
            return false;
        }
    };

    const handleUnpublishStyle = async (id) => {
        try {
            await unpublishStyle(id);
            return true;
        } catch (err) {
            console.error("Unpublish style failed:", err);
            setErrorMsg(err.message || "取消共享風格失敗");
            return false;
        }
    };

    const handleCopyStyle = async (id) => {
        try {
            await copyStyle(id);
            return true;
        } catch (err) {
            console.error("Copy style failed:", err);
            setErrorMsg(err.message || "複製風格失敗");
            return false;
        }
    };

    // ─── Template Functions ───
    const applyTemplate = (template) => {
        if (template.userScript) {
            setUserScript(template.userScript);
            setOptimizedPromptEn(''); // 重置優化 prompt，退回重新優化或套用 template 狀態
        }
        if (template.stylePrompt) {
            setAnalyzedStyle(template.stylePrompt);
            setAnalysisResultData({ style_prompt: template.stylePrompt });
            setAppliedStyleId(template.styleId || null);
        }
        setActiveTab('general');
    };

    const handleDeleteTemplate = async (id, e) => {
        if (e) e.stopPropagation();
        if (!user || !confirm('確定要刪除此範本嗎？')) return;
        try { await removeTemplate(id); } catch (err) { console.error('Delete template failed:', err); }
    };

    const handleLanguageChange = (lang) => {
        setImageLanguage(lang);
        setOptimizedPromptEn('');
        try { localStorage.setItem('genpic_image_language', lang); } catch { /* ignore */ }
    };

    const handleAspectRatioChange = (ratio) => {
        setAspectRatio(ratio);
        setOptimizedPromptEn('');
    };

    const generateInfographic = async () => {
        if (!workspace.canSubmit(userScript)) return;
        try {
            const quality = requireGenerationQuality();
            const { styleId, failedCount } = await workspace.submit({
                // 若有 AI 智能優化後的英文 prompt 就優先使用，否則使用畫面上的 userScript
                prompt: optimizedPromptEn || userScript,
                userScript,
                stylePrompt: analyzedStyle,
                styleTags: paletteStyleTags,
                styleId: appliedStyleId || analysisResultData?.styleId || null,
                imagePurpose,
                aspectRatio,
                imageQuality: quality,
                imageLanguage,
                count: variantCount,
            });
            if (styleId) {
                markStyleUsed(styleId).catch((err) => {
                    console.warn("Style usage tracking failed:", err);
                });
            }
            setErrorMsg('');
            setWarningMsg(failedCount ? `${variantCount} 張中有 ${failedCount} 張生成失敗，已顯示其餘成功的圖片。` : '');
            clearRefineError();
            if (isMobileLayout) setShowMobilePreview(true);
        } catch (err) {
            if (err.name === 'AbortError') {
                setErrorMsg(err.message);
                return;
            }
            console.error("Image Generation Failed:", err);
            setErrorMsg(`${workspace.isTransform ? '圖片修改' : '圖片生成'}失敗: ${err.message || "請稍後再試"}`);
        }
    };

    const loadFromHistory = (item) => {
        setUserScript(item.userScript);
        setOptimizedPromptEn(''); // 歷史紀錄沒有記錄優化後的 prompt，所以清空
        setAnalyzedStyle(item.stylePrompt || '');
        setAnalysisResultData(null);
        imageVersions.startChain({
            jobId: item.jobId || null,
            imageUrl: item.imageUrl,
            instruction: item.userScript || '',
            fromHistory: true,
        });
        clearRefineError();
        setAppliedStyleId(item.styleId || null);
        setActiveTab('general');
    };

    const handleDownload = () => {
        if (!generatedImage) return;
        const link = document.createElement('a');
        link.href = generatedImage;
        const nameFallback = `generated-infographic-${Date.now()}.png`;
        link.download = generatedFilename ? `${generatedFilename}.png` : nameFallback;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    const handleRefine = (instruction, options) =>
        refine(instruction, () => ({ imageQuality: requireGenerationQuality(), imageLanguage }), options);

    const handleSelectVersion = (versionId) => {
        imageVersions.selectVersion(versionId);
        clearRefineError();
    };

    const canConvertToVideo = Boolean(profile?.videoEnabled && activeVersion?.jobId);
    const handleConvertToVideo = () => {
        newVideo({
            sourceImageJobId: activeVersion.jobId,
            previewUrl: generatedImage,
            name: activeVersion.instruction || "目前圖片",
        });
        openStudio('video');
    };
    const handleMobileConvertToVideo = () => {
        mobileResult.current?.closeThen(handleConvertToVideo);
    };

    const previewProps = {
        generatedImage,
        isGenerating,
        aspectRatio,
        generationStatus,
        promptSummary: userScript,
        onDownload: handleDownload,
        user,
        isRefining,
        refineError,
        onRefine: handleRefine,
        onPreciseEdit: () => setIsPreciseEditOpen(true),
        isCompressedPreview: Boolean(activeVersion?.fromHistory),
        versionRows: imageVersions.rows,
        activeVersionId: imageVersions.activeVersionId,
        onSelectVersion: handleSelectVersion,
        getVersion: imageVersions.getVersion,
        onExpand: (rect) => setCanvasOrigin({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
            scale: Math.min(1, Math.max(0.2, Math.min(rect.width / window.innerWidth, rect.height / window.innerHeight))),
        }),
        onConvertToVideo: canConvertToVideo ? handleConvertToVideo : undefined,
    };

    const chainPrompt = imageVersions.versions[0]?.instruction;
    const suggestsRefine = Boolean(generatedImage) && !workspace.attachment && isNearDuplicatePrompt(chainPrompt, userScript);

    const focusRefineInput = () => {
        // 手機版的修改輸入列在結果頁裡；同步開啟才能在同一次點擊內叫出鍵盤。
        if (isMobileLayout) flushSync(() => setShowMobilePreview(true));
        const inputs = [...document.querySelectorAll('[data-refine-input]')];
        const input = inputs.find((element) => element.getClientRects().length > 0) || inputs[0];
        input?.scrollIntoView({ block: 'nearest' });
        input?.focus();
    };

    // --- Tab 定義 ---
    const tabs = [
        { id: 'general', label: '快速創作', icon: QuickCreate },
        { id: 'create', label: '工作室', icon: Studio },
        { id: 'library', label: '素材中心', icon: Library },
    ];
    const studioCommands = [
        ...availableCreateModes(videoEnabled).map((mode) => ({
            ...CREATE_MODES[mode],
            label: `切換至${CREATE_MODES[mode].label}模式`,
            keywords: [mode, '工作室'],
            active: createOpen && createMode === mode,
            run: () => openStudio(mode),
        })),
        {
            label: '新創作（圖片）',
            icon: Plus,
            disabled: Boolean(imageChat.sending || imageChat.isLoadingChat || imageChat.attachment ||
                (!imageChat.chat && (imageChat.draft || imageChat.style)) || imageChat.saveStatus === 'error'),
            run: () => {
                openStudio('image');
                void imageChat.startNewChat();
            },
        },
    ];
    // --- Render ---
    return (
        <div className="h-[100dvh] flex flex-col bg-background text-foreground font-sans overflow-hidden pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">

            {/* ═══════════ Top Header Bar ═══════════ */}
            <AppHeader
                tabs={tabs}
                activeTab={activeTab}
                onTabChange={setActiveTab}
                user={user}
                isAdmin={isAdmin}
                isLoading={isLoading}
                onOpenAdmin={() => navigate("/admin")}
                onLogin={() => navigate("/login")}
                onLogout={handleLogout}
                mobileActionsRef={setMobileHeaderActions}
                studioCommands={studioCommands}
            />

            {/* ═══════════ Main Content Area ═══════════ */}
            <main className="flex-1 min-h-0 flex flex-col">
                {profileError && (
                    <div role="alert" className="flex items-center gap-3 border-b border-destructive/30 bg-destructive/10 px-4 py-3 text-sm">
                        <span>{profileError}</span>
                        <Button variant="outline" disabled={isProfileLoading} onClick={() => {
                            void refreshProfile().catch((error) => {
                                console.error('Profile refresh failed:', error);
                            });
                        }}>重新載入設定</Button>
                    </div>
                )}

                {activeTab === 'general' && (
                    <div className="flex-1 flex flex-col min-h-0">

                        {/* Error / Warning Messages */}
                        {(errorMsg || warningMsg) && (
                            <div className="shrink-0 px-4 lg:px-8 pt-3 space-y-2">
                                {errorMsg && (
                                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-destructive/50 bg-destructive/5 text-destructive animate-in fade-in slide-in-from-top-2 duration-(--motion-enter) ease-emphasized motion-reduce:animate-none">
                                        <AlertCircle className="icon-sm shrink-0" />
                                        <span className="text-sm">{errorMsg}</span>
                                    </div>
                                )}
                                {warningMsg && (
                                    <div className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-warning/50 bg-warning/10 animate-in fade-in slide-in-from-top-2 duration-(--motion-enter) ease-emphasized motion-reduce:animate-none">
                                        <AlertCircle className="icon-sm text-warning shrink-0" />
                                        <span className="text-sm text-foreground">{warningMsg}</span>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* ─── Two-Column Layout (Controls + Preview) ─── */}
                        <div className="flex-1 min-h-0 flex flex-col gap-3 lg:bg-muted/25 px-4 py-3 lg:px-8 overflow-y-auto lg:overflow-hidden custom-scrollbar">
                            <div className="flex-1 min-h-0 flex flex-col gap-4 lg:grid lg:grid-cols-5 lg:gap-6">
                                {/* Left: Controls (takes 3/5 on large screens) */}
                                <div className="lg:col-span-3 min-h-0 lg:overflow-y-auto lg:custom-scrollbar pl-px pr-1">
                                    <ScriptEditor
                                        userScript={userScript}
                                        onUserScriptChange={setUserScript}
                                        onOptimizedPromptEnChange={setOptimizedPromptEn}
                                        imageLanguage={imageLanguage}
                                        onImageLanguageChange={handleLanguageChange}
                                        imagePurpose={imagePurpose}
                                        aspectRatio={aspectRatio}
                                        onImagePurposeChange={setImagePurpose}
                                        onFocus={() => setIsInputFocused(true)}
                                        onBlur={() => setTimeout(() => setIsInputFocused(false), 100)}
                                        hideGenerate
                                        savedStyles={savedStyles}

                                        // 風格與內容整合
                                        analyzedStyle={analyzedStyle}
                                        onApplyStyle={applySavedStyle}
                                        onClearStyle={handleClearStyle}
                                        analysisResultData={analysisResultData}

                                        attachmentPurpose={workspace.attachment ? workspace.purpose : null}
                                        onUseStyleTransfer={workspace.attachment ? handleUseStyleTransfer : undefined}
                                        onAttachFile={handleAttachFile}
                                        isUploadingAttachment={workspace.isUploadingAttachment}
                                        imageInputsSlot={
                                            <ImageInputs
                                                attachment={workspace.attachment}
                                                isUploadingAttachment={workspace.isUploadingAttachment}
                                                purposeId={workspace.purpose.id}
                                                onPurposeChange={handleAttachmentPurposeChange}
                                                onAttachFile={handleAttachFile}
                                                onAttachCurrentResult={handleAttachCurrentResult}
                                                onClearAttachment={handleClearAttachment}
                                                styleReferencePreview={referencePreview}
                                                isUploadingStyleReference={isUploadingStyleReference}
                                                onStyleReferenceUpload={handleStyleReferenceUpload}
                                                onStyleReferenceCurrentResult={handleStyleReferenceCurrentResult}
                                                onClearStyleReference={handleClearStyleReference}
                                                canUseCurrentResult={Boolean(generatedImage) && !isGenerating}
                                                styleAnalysis={
                                                    <StyleAnalysisPanel
                                                        analyzedStyle={analyzedStyle}
                                                        analysisResultData={analysisResultData}
                                                        analysisPhase={analysisPhase}
                                                        isAnalyzing={isAnalyzing}
                                                        isUploading={isUploadingStyleReference}
                                                        newStyleName={newStyleName}
                                                        newStyleTags={newStyleTags}
                                                        isSavingStyle={isSavingStyle}
                                                        isSaved={isStyleSaved}
                                                        onAnalyze={analyzeImageStyle}
                                                        onStyleNameChange={handleStyleNameChange}
                                                        onStyleTagsChange={handleStyleTagsChange}
                                                        onSaveStyle={saveCurrentStyle}
                                                    />
                                                }
                                            />
                                        }

                                        onSaveTemplate={saveTemplate}
                                        analyzedStyleForTemplate={analyzedStyle}

                                        // 調色盤與快捷鍵
                                        onPaletteStyleChange={handlePaletteStyleChange}
                                        onGenerate={generateInfographic}
                                        paletteStyleTags={paletteStyleTags}
                                    />

                                </div>

                                {/* Right: Preview (takes 2/5 on large screens) */}
                                {!isMobileLayout && (
                                <section
                                    aria-label="圖片預覽"
                                    className="lg:col-span-2 relative flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card bg-dot-grid bg-size-[20px_20px]"
                                >
                                    <ImagePreview {...previewProps} />
                                </section>
                                )}
                            </div>
                        </div>

                        {/* Fixed Bottom Generate Bar */}
                        <GenerateBar
                                aspectRatio={aspectRatio}
                                onAspectRatioChange={handleAspectRatioChange}
                                imageQuality={imageQuality}
                                onImageQualityChange={setImageQuality}
                                imageModelConfig={imageModelConfig}
                                imageLanguage={imageLanguage}
                                onImageLanguageChange={handleLanguageChange}
                                variantCount={variantCount}
                                onVariantCountChange={setVariantCount}
                                configurationError={modelSetupError}
                                isGenerating={isGenerating}
                                generationStatus={generationStatus}
                                onCancelGeneration={cancelGeneration}
                                onGenerate={generateInfographic}
                                buttonText={workspace.purpose.buttonText}
                                isGeneratingText={workspace.isTransform ? "AI 修改中…" : "AI 生成中…"}
                                ActionIcon={workspace.isTransform ? RefineImage : GenerateImage}
                                aspectRatioLocked={workspace.aspectRatioLocked}
                                onSuggestRefine={suggestsRefine ? focusRefineInput : undefined}
                                compact={isMobileLayout}
                                resultImage={generatedImage}
                                onOpenResult={() => setShowMobilePreview(true)}
                                disabled={!workspace.canSubmit(userScript)}
                            />
                    </div>
                )}

                <UnifiedCreate
                    active={createOpen}
                    mode={createMode}
                    onModeChange={changeCreateMode}
                    videoEnabled={videoEnabled}
                    imageChat={imageChat}
                    deckChat={deckChat}
                    videoSessions={videoSessions}
                    onNewVideo={() => newVideo()}
                    onOpenVideo={openVideoSession}
                    isMobile={isMobileLayout}
                    mobileHeaderActions={mobileHeaderActions}
                    renderMode={(mode, layout) => {
                        if (mode === 'deck') return <PptMasterStudio layout={layout} deckChat={deckChat} />;
                        if (mode === 'image') return (
                            <Suspense fallback={workspaceLoading}>
                                <ChatWorkspace layout={layout} chat={imageChat} savedStyles={savedStyles} templates={templates}
                                    historyItems={historyItems} historyLoading={historyLoading} historyError={historyError}
                                    imageModelConfig={imageModelConfig} modelSetupError={modelSetupError} user={user} />
                            </Suspense>
                        );
                        return (
                            <>
                                {videoSessions.isOpening && (
                                    <div className="m-auto flex items-center gap-2 text-sm text-muted-foreground" role="status">
                                        <Loading className="size-5 animate-spin motion-reduce:animate-none" aria-hidden="true" />
                                        正在開啟創作紀錄…
                                    </div>
                                )}
                                <div className={videoSessions.isOpening ? 'hidden' : 'flex min-h-0 flex-1 flex-col'}>
                                    <Suspense fallback={workspaceLoading}>
                                        <VideoWorkspace key={videoSessions.workspaceKey} layout={videoSessions.isOpening ? { ...layout, active: false } : layout}
                                            models={profile.videoModels || []} settings={profile.videoSettings}
                                            historyItems={historyItems} historyLoading={historyLoading} historyError={historyError}
                                            initialSource={videoSource} onSaveHistory={saveVideoHistoryItem} onRefreshHistory={refreshHistory}
                                            sessions={videoSessions} onNew={newVideo} />
                                    </Suspense>
                                </div>
                            </>
                        );
                    }}
                />

                {/* ─── Unified Asset Center ─── */}
                {activeTab === 'library' && (
                    <div className="flex-1 overflow-y-auto px-4 py-6 custom-scrollbar lg:px-8 2xl:px-12">
                        <AssetCenter
                            initialSection={initialLibrarySection}
                            initialViewMode={initialLibraryViewMode}
                            templates={templates}
                            templatesLoading={templatesLoading}
                            templatesError={templatesError}
                            savedStyles={savedStyles}
                            historyItems={historyItems}
                            historyLoading={historyLoading}
                            historyError={historyError}
                            historySearchQuery={searchQuery}
                            onHistorySearchChange={setSearchQuery}
                            styleSearchQuery={styleSearchQuery}
                            onStyleSearchChange={(value) => {
                                setStyleSearchQuery(value);
                                searchStyles(value);
                            }}
                            isLoadingStyles={isLoadingStyles}
                            isSearchingStyles={isSearching}
                            styleError={styleError}
                            styleScope={styleScope}
                            onStyleScopeChange={setStyleScope}
                            styleSort={styleSort}
                            onStyleSortChange={setStyleSort}
                            onApplyTemplate={applyTemplate}
                            onDeleteTemplate={handleDeleteTemplate}
                            onDeleteTemplates={removeTemplates}
                            onUpdateTemplate={updateTemplate}
                            onCreateTemplate={saveTemplate}
                            onApplyStyle={applySavedStyle}
                            onDeleteStyle={deleteSavedStyle}
                            onDeleteStyles={deleteStyles}
                            onUpdateStyle={updateStyle}
                            onCreateStyle={createStyle}
                            onPublishStyle={handlePublishStyle}
                            onUnpublishStyle={handleUnpublishStyle}
                            onCopyStyle={handleCopyStyle}
                            onLoadHistory={loadFromHistory}
                            onDeleteHistory={deleteHistoryItem}
                            onDeleteHistoryItems={deleteHistoryItems}
                            onGoCreate={(target) => target === 'video' && videoEnabled ? openStudio('video') : setActiveTab('general')}
                            videoSessions={profile?.videoEnabled ? videoSessions : null}
                            onOpenVideoSession={openVideoSession}
                            onConvertToVideo={(item) => {
                                if (!profile?.videoEnabled || !item.jobId) return;
                                newVideo({
                                    sourceImageJobId: item.jobId,
                                    previewUrl: item.imageUrl,
                                    name: item.userScript || "素材圖片",
                                });
                                openStudio('video');
                            }}
                        />
                    </div>
                )}
            </main>

            {/* ═══════════ 手機版：生成結果頁 ═══════════ */}
            <AnimatePresence>
            {isMobileLayout && showMobilePreview && generatedImage && (
                <MobileResultView key="mobile-result" ref={mobileResult} onClose={() => setShowMobilePreview(false)}>
                    <div className="p-3">
                        <ImagePreview {...previewProps} onConvertToVideo={canConvertToVideo ? handleMobileConvertToVideo : undefined} />
                    </div>
                </MobileResultView>
            )}
            </AnimatePresence>

            <AnimatePresence>
            {canvasOrigin && activeVersion && (
                <ExpandedCanvas
                    key="expanded-canvas"
                    origin={canvasOrigin}
                    version={activeVersion}
                    parent={imageVersions.getVersion(activeVersion.parentId)}
                    getVersionLabel={imageVersions.getVersionLabel}
                    onClose={() => setCanvasOrigin(null)}
                    isRefining={isRefining}
                    refineError={refineError}
                    onRefine={handleRefine}
                    refineDisabled={isGenerating}
                    generationStatus={generationStatus}
                    versionRows={imageVersions.rows}
                    activeVersionId={imageVersions.activeVersionId}
                    onSelectVersion={handleSelectVersion}
                />
            )}
            </AnimatePresence>

            <AnimatePresence>
            {isPreciseEditOpen && activeVersion && (
                <PreciseEditor
                    key="precise-editor"
                    imageUrl={activeVersion.imageUrl}
                    title={`精確編輯 · ${imageVersions.getVersionLabel(activeVersion)}`}
                    subtitle={`結果會成為 ${imageVersions.getVersionLabel(activeVersion)} 的新版本`}
                    isGenerating={isRefining}
                    error={refineError}
                    versionStrip={
                        <VersionStrip
                            rail
                            rows={imageVersions.rows}
                            activeVersionId={imageVersions.activeVersionId}
                            onSelectVersion={handleSelectVersion}
                        />
                    }
                    onApply={({ instruction, mask }) => void handleRefine(instruction, { mask })}
                    onClose={() => setIsPreciseEditOpen(false)}
                />
            )}
            </AnimatePresence>

            {/* 手機版：圖片已生成時，顯示底部快速預覽入口按鈕 */}
            {isMobileLayout && generatedImage && !showMobilePreview && !isGenerating && activeTab === 'library' && (
                <button
                    type="button"
                    className="fixed bottom-[calc(env(safe-area-inset-bottom)+1rem)] right-4 z-40 flex items-center gap-2 rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground shadow-lg hover:bg-primary/90 press-feedback focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    onClick={() => setShowMobilePreview(true)}
                    aria-label="查看生成圖片"
                >
                    <img src={generatedImage} alt="" width={24} height={24} decoding="async" className="w-6 h-6 rounded-md object-cover border border-primary-foreground/30" />
                    查看生成圖片
                </button>
            )}

        </div>
    );
}

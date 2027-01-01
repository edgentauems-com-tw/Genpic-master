import { useCallback, useEffect, useState } from "react";

import {
    addTemplate,
    deleteTemplate,
    listTemplates,
    updateTemplate as updateTemplateApi,
} from "../services/storageService";

export default function useTemplates({ user }) {
    const [templates, setTemplates] = useState([]);
    const [isLoading, setIsLoading] = useState(Boolean(user));
    const [loadError, setLoadError] = useState("");

    // 登入後自動載入
    useEffect(() => {
        if (!user) return undefined;
        let cancelled = false;

        const load = async () => {
            setIsLoading(true);
            setLoadError("");
            try {
                const items = await listTemplates();
                if (!cancelled) setTemplates(items || []);
            } catch (error) {
                if (!cancelled) setLoadError(error.message || "範本載入失敗");
            } finally {
                if (!cancelled) setIsLoading(false);
            }
        };

        load();
        return () => {
            cancelled = true;
        };
    }, [user]);

    const refreshTemplates = useCallback(async () => {
        const items = await listTemplates();
        setTemplates(items || []);
        setLoadError("");
    }, []);

    const saveTemplate = useCallback(
        async (data) => {
            if (!user) return;
            if (!data.name || !data.name.trim()) {
                throw new Error("請輸入範本名稱");
            }

            await addTemplate(data);
            await refreshTemplates();
        },
        [user, refreshTemplates]
    );

    const updateTemplate = useCallback(
        async (id, data) => {
            if (!user) return;
            await updateTemplateApi(id, data);
            await refreshTemplates();
        },
        [user, refreshTemplates]
    );

    const removeTemplate = useCallback(
        async (templateId) => {
            if (!user) return;
            await deleteTemplate(templateId);
            await refreshTemplates();
        },
        [user, refreshTemplates]
    );

    const removeTemplates = useCallback(
        async (templateIds) => {
            if (!user || !templateIds || templateIds.length === 0) return;
            await Promise.all(templateIds.map((id) => deleteTemplate(id)));
            await refreshTemplates();
        },
        [user, refreshTemplates]
    );

    return {
        templates,
        isLoading,
        loadError,
        saveTemplate,
        updateTemplate,
        removeTemplate,
        removeTemplates,
    };
}

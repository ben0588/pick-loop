"use client";

import { useEffect, useRef, useState } from "react";
import { type Data, initialData, ssrPlaceholderData } from "./data";
import { readData, requestPersistentStorage, writeData } from "./storage";

export type SaveState = "loading" | "pending" | "saved" | "error";

export type PickLoopStorageState = {
  data: Data;
  hydrated: boolean;
  setData: React.Dispatch<React.SetStateAction<Data>>;
  saveStatus: string;
  saveState: SaveState;
  storageBlocked: boolean;
  unblockStorage: () => void;
};

export function usePickLoopStorage(onRecoveryWarning: (message: string) => void): PickLoopStorageState {
  const [data, setData] = useState<Data>(() => ssrPlaceholderData());
  const [hydrated, setHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState("正在讀取…");
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [storageBlocked, setStorageBlocked] = useState(false);

  const latestData = useRef<Data>(data);
  const hydratedRef = useRef(false);
  const loadedDataRef = useRef<Data | null>(null);
  const persistRequestedRef = useRef(false);
  const warningRef = useRef(onRecoveryWarning);
  warningRef.current = onRecoveryWarning;

  useEffect(() => {
    try {
      const loaded = readData() ?? initialData();
      setData(loaded);
      latestData.current = loaded;
      loadedDataRef.current = loaded;
      setSaveStatus("已儲存在此瀏覽器");
      setSaveState("saved");
    } catch {
      const fallback = initialData();
      setData(fallback);
      latestData.current = fallback;
      setStorageBlocked(true);
      setSaveStatus("儲存資料無法讀取");
      setSaveState("error");
      warningRef.current(
        "無法讀取舊資料，暫停自動儲存以保留原始內容。請先下載原始資料備份，再選擇啟用儲存。"
      );
    } finally {
      hydratedRef.current = true;
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    latestData.current = data;
    if (!hydratedRef.current || storageBlocked) return;

    setSaveStatus("等待儲存…");
    setSaveState("pending");

    const persist = () => {
      if (!hydratedRef.current) return;
      try {
        writeData(latestData.current);
        setSaveStatus("已儲存在此瀏覽器");
        setSaveState("saved");
        // Request persistent storage after the first user edit, not on load,
        // so browsers that prompt (Firefox) only ask once the user has data to keep.
        if (!persistRequestedRef.current && latestData.current !== loadedDataRef.current) {
          persistRequestedRef.current = true;
          void requestPersistentStorage();
        }
      } catch {
        setSaveStatus("儲存失敗，請匯出備份");
        setSaveState("error");
      }
    };

    const timer = setTimeout(persist, 600);
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") persist();
    };

    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [data, hydrated, storageBlocked]);

  return {
    data,
    hydrated,
    setData,
    saveStatus,
    saveState,
    storageBlocked,
    unblockStorage: () => setStorageBlocked(false),
  };
}

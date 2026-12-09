"use client";

import { useEffect, useRef, useState } from "react";
import { type Data, initialData } from "./data";
import { readData, writeData } from "./storage";

export type SaveState = "loading" | "pending" | "saved" | "error";

export type PickLoopStorageState = {
  data: Data | null;
  setData: React.Dispatch<React.SetStateAction<Data | null>>;
  saveStatus: string;
  saveState: SaveState;
  storageBlocked: boolean;
  unblockStorage: () => void;
};

export function usePickLoopStorage(onRecoveryWarning: (message: string) => void): PickLoopStorageState {
  const [data, setData] = useState<Data | null>(null);
  const [saveStatus, setSaveStatus] = useState("正在讀取…");
  const [saveState, setSaveState] = useState<SaveState>("loading");
  const [storageBlocked, setStorageBlocked] = useState(false);

  const latestData = useRef<Data | null>(null);
  const warningRef = useRef(onRecoveryWarning);
  warningRef.current = onRecoveryWarning;

  useEffect(() => {
    try {
      setData(readData() ?? initialData());
      setSaveStatus("已儲存在此瀏覽器");
      setSaveState("saved");
    } catch {
      setData(initialData());
      setStorageBlocked(true);
      setSaveStatus("儲存資料無法讀取");
      setSaveState("error");
      warningRef.current(
        "無法讀取舊資料，暫停自動儲存以保留原始內容。請先下載原始資料備份，再選擇啟用儲存。"
      );
    }
  }, []);

  useEffect(() => {
    latestData.current = data;
    if (!data || storageBlocked) return;

    setSaveStatus("等待儲存…");
    setSaveState("pending");

    const persist = () => {
      if (!latestData.current) return;
      try {
        writeData(latestData.current);
        setSaveStatus("已儲存在此瀏覽器");
        setSaveState("saved");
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
  }, [data, storageBlocked]);

  return {
    data,
    setData,
    saveStatus,
    saveState,
    storageBlocked,
    unblockStorage: () => setStorageBlocked(false),
  };
}

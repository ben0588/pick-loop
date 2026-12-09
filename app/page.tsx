"use client";

import { useEffect, useRef, useState } from "react";
import {
  type Data,
  type Wheel,
  initialData,
  makeOptions,
  makeWheel,
  parseText,
  randomIndex,
  uid,
  validateData,
} from "../lib/data";
import { readData, writeData } from "../lib/storage";
import { PickLoopDemo } from "../components/stageshow/PickLoopDemo";

function download(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Home() {
  const [data, setData] = useState<Data | null>(null);
  const [saveStatus, setSaveStatus] = useState("正在讀取…");
  const [storageBlocked, setStorageBlocked] = useState(false);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("");
  const [single, setSingle] = useState("");
  const [bulk, setBulk] = useState("");
  const [separated, setSeparated] = useState(false);
  const [dedupe, setDedupe] = useState(true);
  const [tag, setTag] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState("");
  const [resultId, setResultId] = useState("");
  const [importMode, setImportMode] = useState("new");
  const [pendingImport, setPendingImport] = useState<Wheel[] | null>(null);
  const [importName, setImportName] = useState("");
  const [importDuration, setImportDuration] = useState<number | null>(null);

  // Stageshow interactive demo controls
  const [showDemo, setShowDemo] = useState(false);
  const [demoRun, setDemoRun] = useState(0);
  const [demoTheme, setDemoTheme] = useState<"light" | "dark">("light");

  const disc = useRef<HTMLDivElement>(null);
  const manageRef = useRef<HTMLDetailsElement>(null);
  const animation = useRef<Animation | null>(null);
  const angle = useRef(0);
  const latestData = useRef<Data | null>(null);

  useEffect(() => {
    try {
      setData(readData() ?? initialData());
    } catch {
      setData(initialData());
      setStorageBlocked(true);
      setSaveStatus("儲存資料無法讀取");
      setMessage(
        "無法讀取舊資料，暫停自動儲存以保留原始內容。請先下載原始資料備份，再選擇啟用儲存。"
      );
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches
    ) {
      setDemoTheme("dark");
    }
    return () => {
      animation.current?.cancel();
    };
  }, []);

  useEffect(() => {
    latestData.current = data;
    if (!data || storageBlocked) return;
    setSaveStatus("等待儲存…");
    const persist = () => {
      try {
        writeData(latestData.current!);
        setSaveStatus("已儲存在此瀏覽器");
      } catch {
        setSaveStatus("儲存失敗，請匯出備份");
      }
    };
    const timer = setTimeout(persist, 600);
    const hidden = () => {
      if (document.visibilityState === "hidden") persist();
    };
    window.addEventListener("pagehide", persist);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pagehide", persist);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [data, storageBlocked]);

  // Global keyboard shortcuts (Escape to close menus/notices)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (manageRef.current?.open) {
          manageRef.current.open = false;
          return;
        }
        if (message) {
          setMessage("");
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [message]);

  if (!data) {
    return (
      <main className="loading" aria-busy="true">
        正在打開轉個念…
      </main>
    );
  }

  const wheel = data.wheels.find((w) => w.id === data.activeId);
  const enabled = wheel?.options.filter((o) => o.enabled) ?? [];
  const tags = [...new Set(data.wheels.flatMap((w) => w.tags))];
  const preview = parseText(bulk, separated, dedupe);

  const filteredOptions =
    wheel?.options.filter(
      (o) =>
        !searchQuery.trim() ||
        o.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
    ) ?? [];

  const updateWheel = (fn: (w: Wheel) => Wheel) => {
    setResult("");
    setResultId("");
    setData((d) =>
      d
        ? {
            ...d,
            wheels: d.wheels.map((w) => (w.id === d.activeId ? fn(w) : w)),
          }
        : d
    );
  };

  const switchWheel = (id: string) => {
    setData((d) => (d ? { ...d, activeId: id } : d));
    setResult("");
    setResultId("");
    setPage(0);
    setSearchQuery("");
    setBulk("");
    setSingle("");
    setTag("");
    angle.current = 0;
    if (disc.current) disc.current.style.transform = "rotate(0deg)";
  };

  const addWheel = (newWheel: Wheel) => {
    if (data.wheels.length >= 200) {
      setMessage("最多可建立 200 個轉盤。");
      return;
    }
    setData((d) =>
      d
        ? { ...d, wheels: [...d.wheels, newWheel], activeId: newWheel.id }
        : d
    );
    setFilter("");
    setResult("");
    setResultId("");
    setPage(0);
    setSearchQuery("");
    setBulk("");
  };

  const addNames = (names: string[]) => {
    if (!wheel) return;
    const existing = new Set(wheel.options.map((o) => o.name));
    const additions = dedupe
      ? [...new Set(names)].filter((n) => !existing.has(n))
      : names;
    if (wheel.options.length + additions.length > 5000) {
      setMessage("每個轉盤最多 5,000 個選項。");
      return;
    }
    updateWheel((w) => ({
      ...w,
      options: [...w.options, ...makeOptions(additions)],
    }));
    setMessage(
      `已新增 ${additions.length} 個選項${
        names.length !== additions.length ? "，重複項目已略過" : ""
      }。`
    );
  };

  const spin = async () => {
    if (!enabled.length || spinning || !disc.current) return;
    const index = randomIndex(enabled.length);
    const count = Math.min(enabled.length, 60);
    const sector = Math.floor((index * count) / enabled.length);
    const target = 360 - ((sector + 0.5) * 360) / count;
    const start = angle.current;
    const end = start + 360 * 6 + ((target - (start % 360) + 360) % 360);
    setSpinning(true);
    setResult("");
    setResultId("");
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    try {
      animation.current = disc.current.animate(
        [
          { transform: `rotate(${start}deg)` },
          { transform: `rotate(${end}deg)` },
        ],
        {
          duration: reduced ? 100 : data.settings.duration * 1000,
          easing: "cubic-bezier(.12,.75,.12,1)",
          fill: "forwards",
        }
      );
      await animation.current.finished;
      disc.current.style.transform = `rotate(${end % 360}deg)`;
      angle.current = end % 360;
      animation.current.cancel();
      setResult(enabled[index].name);
      setResultId(enabled[index].id);
    } catch {
      /* Animation cancellation on unmount. */
    } finally {
      setSpinning(false);
    }
  };

  const readFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setMessage("請選擇 5 MB 以內的檔案。");
      return;
    }
    try {
      const text = (await file.text()).replace(/^\uFEFF/, "");
      let imported: Wheel[];
      if (/\.json$/i.test(file.name)) {
        const backup = validateData(JSON.parse(text));
        imported = backup.wheels;
        setImportDuration(backup.settings.duration);
      } else if (/\.txt$/i.test(file.name)) {
        const names = parseText(text, separated, dedupe);
        if (names.length > 5000)
          throw new Error("每個轉盤最多 5,000 個選項。");
        imported = [makeWheel(file.name.replace(/\.txt$/i, ""), names)];
        setImportDuration(null);
      } else {
        throw new Error("請選擇 .txt 或 .json 檔案。");
      }
      if (!imported.length) throw new Error("檔案中沒有轉盤。");
      setPendingImport(imported);
      setImportName(file.name);
      setMessage("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "檔案讀取失敗。");
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    if (importMode === "append") {
      if (!wheel) {
        setMessage("請先建立一個轉盤。");
        return;
      }
      const options = pendingImport.flatMap((w) => w.options);
      const seen = new Set(wheel.options.map((o) => o.name));
      const additions = options
        .filter((o) => {
          if (dedupe && seen.has(o.name)) return false;
          seen.add(o.name);
          return true;
        })
        .map((o) => ({ ...o, id: uid() }));
      if (wheel.options.length + additions.length > 5000) {
        setMessage("合併後超過 5,000 個選項。");
        return;
      }
      updateWheel((w) => ({ ...w, options: [...w.options, ...additions] }));
    } else {
      if (data.wheels.length + pendingImport.length > 200) {
        setMessage("匯入後超過 200 個轉盤。");
        return;
      }
      const copies = pendingImport.map((w) => ({
        ...w,
        id: uid(),
        options: w.options.map((o) => ({ ...o, id: uid() })),
      }));
      setData((d) =>
        d
          ? {
              ...d,
              wheels: [...d.wheels, copies[0], ...copies.slice(1)],
              activeId: copies[0].id,
              settings:
                importDuration === null
                  ? d.settings
                  : { duration: importDuration },
            }
          : d
      );
      setFilter("");
      setPage(0);
      setSearchQuery("");
      setResult("");
      setResultId("");
    }
    setPendingImport(null);
    setMessage("匯入完成。");
  };

  const count = Math.min(enabled.length, 60);
  const colors = [
    "var(--slice-1)",
    "var(--slice-2)",
    "var(--slice-3)",
    "var(--slice-4)",
    "var(--slice-5)",
    "var(--slice-6)",
  ];

  const isSaved = saveStatus.startsWith("已儲存");
  const isSaveError =
    saveStatus.includes("失敗") || saveStatus.includes("無法讀取");

  return (
    <main>
      <header className="app-header">
        <div className="brand-group">
          <div className="brand-mark" aria-hidden="true">
            念
          </div>
          <div>
            <a className="brand" href="/">
              轉個念<span>PickLoop</span>
            </a>
            <p className="brand-subtitle">選不出來，就轉個念。</p>
          </div>
        </div>
        <div className="header-controls">
          <button
            type="button"
            className="demo-toggle-btn"
            aria-expanded={showDemo}
            onClick={() => setShowDemo((v) => !v)}
          >
            <span className="demo-dot" aria-hidden="true" />
            {showDemo ? "收起操作示範" : "互動操作示範"}
          </button>
          <span
            className="save-status"
            role="status"
            data-state={isSaveError ? "error" : isSaved ? "saved" : "pending"}
          >
            <span aria-hidden="true">
              {isSaveError ? "⚠" : isSaved ? "✓" : "⟳"}
            </span>
            {saveStatus}
          </span>
        </div>
      </header>

      {showDemo && (
        <section className="showcase-section" aria-label="Stageshow 互動操作示範">
          <div className="showcase-header">
            <div className="showcase-title-group">
              <span className="showcase-badge">STAGESHOW 動態導覽</span>
              <h2>三秒看懂「轉個念」：新增想法、轉動盤面、收下決定</h2>
              <p>
                以真實產品比例呈現：在左側輸入選項、右側啟動轉盤，結果立即落定。支援自動循環與無障礙靜態海報幀。
              </p>
            </div>
            <div className="showcase-actions">
              <button
                type="button"
                onClick={() =>
                  setDemoTheme((t) => (t === "light" ? "dark" : "light"))
                }
              >
                {demoTheme === "light" ? "切換深色舞台" : "切換淺色舞台"}
              </button>
              <button
                type="button"
                onClick={() => setDemoRun((n) => n + 1)}
              >
                ↻ 重播示範
              </button>
            </div>
          </div>
          <div className="showcase-stage-wrap">
            <PickLoopDemo key={`${demoRun}-${demoTheme}`} theme={demoTheme} />
          </div>
        </section>
      )}

      {storageBlocked && (
        <div className="notice" role="alert">
          <p>⚠ 舊資料受保護，自動儲存已暫停。</p>
          <button
            onClick={() => {
              try {
                download(
                  "pickloop-recovery.txt",
                  localStorage.getItem("pickloop:data") ?? "",
                  "text/plain;charset=utf-8"
                );
              } catch {
                setMessage("瀏覽器禁止存取儲存空間。");
              }
            }}
          >
            下載原始資料
          </button>
          <button
            onClick={() => {
              if (
                confirm("啟用儲存會以目前資料覆蓋原有內容，確定繼續？")
              )
                setStorageBlocked(false);
            }}
          >
            啟用儲存
          </button>
        </div>
      )}

      {message && (
        <div className="notice" role="status">
          <span>{message}</span>
          <button aria-label="關閉訊息" onClick={() => setMessage("")}>
            ×
          </button>
        </div>
      )}

      <div className="workspace">
        <fieldset className="editor" disabled={spinning}>
          <section className="panel">
            <div className="section-heading">
              <h2>
                我的轉盤
                <span className="count-pill">{data.wheels.length}</span>
              </h2>
              <button onClick={() => addWheel(makeWheel())}>＋ 新增</button>
            </div>

            {!!tags.length && (
              <div className="tags" aria-label="依標籤篩選">
                <button
                  className={!filter ? "selected" : ""}
                  onClick={() => setFilter("")}
                >
                  全部
                </button>
                {tags.map((t) => (
                  <button
                    key={t}
                    className={filter === t ? "selected" : ""}
                    onClick={() => setFilter(filter === t ? "" : t)}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}

            <div className="wheel-list">
              {data.wheels
                .filter((w) => !filter || w.tags.includes(filter))
                .map((w) => (
                  <button
                    className={`wheel-item ${
                      w.id === data.activeId ? "selected" : ""
                    }`}
                    key={w.id}
                    onClick={() => switchWheel(w.id)}
                    aria-pressed={w.id === data.activeId}
                  >
                    <span className="wheel-item-info">
                      <span className="wheel-item-name">{w.name}</span>
                      {!!w.tags.length && (
                        <span className="wheel-item-tags">
                          #{w.tags.join(" #")}
                        </span>
                      )}
                    </span>
                    <small>
                      {w.options.filter((o) => o.enabled).length} 個選項
                    </small>
                  </button>
                ))}
              {!data.wheels.length && (
                <p className="muted">建立第一個轉盤，放進你的選項。</p>
              )}
              {!!filter &&
                !data.wheels.some((w) => w.tags.includes(filter)) && (
                  <p className="muted">
                    此標籤沒有轉盤。
                    <button onClick={() => setFilter("")}>顯示全部</button>
                  </p>
                )}
            </div>
          </section>

          {wheel && (
            <section className="panel">
              <div className="section-heading">
                <h2>編輯轉盤</h2>
                <details className="manage" ref={manageRef}>
                  <summary>管理</summary>
                  <div className="manage-actions">
                    <button
                      onClick={() => {
                        addWheel({
                          ...wheel,
                          id: uid(),
                          name: `${wheel.name}（副本）`,
                          options: wheel.options.map((o) => ({
                            ...o,
                            id: uid(),
                          })),
                        });
                        if (manageRef.current) manageRef.current.open = false;
                      }}
                    >
                      複製轉盤
                    </button>
                    <button
                      className="danger"
                      onClick={() => {
                        if (
                          confirm(
                            `刪除「${wheel.name}」？此操作無法復原。`
                          )
                        ) {
                          const rest = data.wheels.filter(
                            (w) => w.id !== wheel.id
                          );
                          setData({
                            ...data,
                            wheels: rest,
                            activeId: rest[0]?.id ?? "",
                          });
                          setResult("");
                          setResultId("");
                          setPage(0);
                        }
                      }}
                    >
                      刪除轉盤
                    </button>
                  </div>
                </details>
              </div>

              <label className="field-label" htmlFor="wheel-name">
                轉盤名稱
              </label>
              <input
                id="wheel-name"
                value={wheel.name}
                maxLength={120}
                onChange={(e) =>
                  updateWheel((w) => ({ ...w, name: e.target.value }))
                }
                onBlur={() => {
                  if (!wheel.name.trim())
                    updateWheel((w) => ({ ...w, name: "未命名轉盤" }));
                }}
              />

              <div className="tags current-tags">
                {wheel.tags.map((t) => (
                  <button
                    key={t}
                    aria-label={`移除標籤 ${t}`}
                    onClick={() =>
                      updateWheel((w) => ({
                        ...w,
                        tags: w.tags.filter((v) => v !== t),
                      }))
                    }
                  >
                    {t} ×
                  </button>
                ))}
              </div>

              <form
                className="input-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const t = tag.trim();
                  if (t)
                    updateWheel((w) => ({
                      ...w,
                      tags: [...new Set([...w.tags, t])],
                    }));
                  setTag("");
                }}
              >
                <input
                  aria-label="新標籤"
                  placeholder="加個標籤，例如：週末"
                  value={tag}
                  maxLength={40}
                  onChange={(e) => setTag(e.target.value)}
                />
                <button disabled={!tag.trim()}>加標籤</button>
              </form>

              <div className="divider" />

              <label className="field-label" htmlFor="single-option">
                加入選項
              </label>
              <form
                className="input-row"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (single.trim()) {
                    addNames([single.trim()]);
                    setSingle("");
                  }
                }}
              >
                <input
                  id="single-option"
                  value={single}
                  placeholder="輸入選項，按 Enter 新增"
                  onChange={(e) => setSingle(e.target.value)}
                />
                <button disabled={!single.trim()}>新增</button>
              </form>

              <details className="bulk">
                <summary>一次貼上多個選項</summary>
                <label className="field-label" htmlFor="bulk-options">
                  每行一個選項
                </label>
                <textarea
                  id="bulk-options"
                  rows={5}
                  value={bulk}
                  onChange={(e) => setBulk(e.target.value)}
                  placeholder={"散步走走\n看一部電影\n好好休息"}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={separated}
                    onChange={(e) => setSeparated(e.target.checked)}
                  />
                  同時依逗號、頓號、Tab 分隔（也適用 TXT 匯入）
                </label>
                <label className="check">
                  <input
                    type="checkbox"
                    checked={dedupe}
                    onChange={(e) => setDedupe(e.target.checked)}
                  />
                  移除重複選項（也適用逐項新增與檔案合併）
                </label>
                <p className="muted">
                  空白行會自動略過 · 預覽 {preview.length} 個選項
                </p>
                {!!preview.length && (
                  <ol className="preview">
                    {preview.slice(0, 30).map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                    {preview.length > 30 && (
                      <li>其餘 {preview.length - 30} 個選項…</li>
                    )}
                  </ol>
                )}
                <button
                  disabled={!preview.length}
                  onClick={() => {
                    if (wheel.options.length + preview.length <= 5000) {
                      addNames(preview);
                      setBulk("");
                    } else setMessage("每個轉盤最多 5,000 個選項。");
                  }}
                >
                  加入轉盤
                </button>
              </details>

              <div className="section-heading options-heading">
                <h2>選項清單</h2>
                <small className="count-pill">
                  {enabled.length} / {wheel.options.length} 已啟用
                </small>
              </div>

              {wheel.options.length > 0 && (
                <div className="options-toolbar">
                  <div className="options-batch">
                    <button
                      type="button"
                      disabled={enabled.length === wheel.options.length}
                      onClick={() =>
                        updateWheel((w) => ({
                          ...w,
                          options: w.options.map((o) => ({
                            ...o,
                            enabled: true,
                          })),
                        }))
                      }
                    >
                      全部啟用
                    </button>
                    <button
                      type="button"
                      disabled={enabled.length === 0}
                      onClick={() =>
                        updateWheel((w) => ({
                          ...w,
                          options: w.options.map((o) => ({
                            ...o,
                            enabled: false,
                          })),
                        }))
                      }
                    >
                      全部停用
                    </button>
                  </div>
                </div>
              )}

              {wheel.options.length > 8 && (
                <div className="option-search">
                  <input
                    type="search"
                    aria-label="搜尋選項"
                    placeholder="搜尋此轉盤的選項…"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setPage(0);
                    }}
                  />
                </div>
              )}

              <div className="option-list">
                {filteredOptions
                  .slice(page * 50, page * 50 + 50)
                  .map((o, i) => (
                    <div
                      className={`option ${!o.enabled ? "off" : ""}`}
                      key={o.id}
                    >
                      <span className="option-index" aria-hidden="true">
                        {String(page * 50 + i + 1).padStart(2, "0")}
                      </span>
                      <input
                        type="checkbox"
                        aria-label={`啟用 ${o.name}`}
                        checked={o.enabled}
                        onChange={() =>
                          updateWheel((w) => ({
                            ...w,
                            options: w.options.map((v) =>
                              v.id === o.id
                                ? { ...v, enabled: !v.enabled }
                                : v
                            ),
                          }))
                        }
                      />
                      <input
                        aria-label={`選項 ${page * 50 + i + 1}`}
                        value={o.name}
                        onChange={(e) =>
                          updateWheel((w) => ({
                            ...w,
                            options: w.options.map((v) =>
                              v.id === o.id
                                ? { ...v, name: e.target.value }
                                : v
                            ),
                          }))
                        }
                        onBlur={() => {
                          if (!o.name.trim())
                            updateWheel((w) => ({
                              ...w,
                              options: w.options.map((v) =>
                                v.id === o.id
                                  ? { ...v, name: "未命名選項" }
                                  : v
                              ),
                            }));
                        }}
                      />
                      <button
                        aria-label={`刪除選項 ${o.name}`}
                        onClick={() => {
                          updateWheel((w) => ({
                            ...w,
                            options: w.options.filter((v) => v.id !== o.id),
                          }));
                          if (
                            page > 0 &&
                            filteredOptions.length - 1 <= page * 50
                          )
                            setPage(page - 1);
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                {!wheel.options.length && (
                  <p className="muted" style={{ padding: "12px 0" }}>
                    還沒有選項，先加幾個想法吧。
                  </p>
                )}
                {!!wheel.options.length && !filteredOptions.length && (
                  <p className="muted" style={{ padding: "12px 0" }}>
                    找不到符合「{searchQuery}」的選項。
                  </p>
                )}
              </div>

              {filteredOptions.length > 50 && (
                <div className="pagination">
                  <button
                    disabled={!page}
                    onClick={() => setPage(page - 1)}
                  >
                    上一頁
                  </button>
                  <span>
                    {page + 1} / {Math.ceil(filteredOptions.length / 50)}
                  </span>
                  <button
                    disabled={(page + 1) * 50 >= filteredOptions.length}
                    onClick={() => setPage(page + 1)}
                  >
                    下一頁
                  </button>
                </div>
              )}
            </section>
          )}

          <details className="panel advanced">
            <summary>匯入、匯出與設定</summary>
            <div className="advanced-content">
              <h3>匯入檔案</h3>
              <label className="field-label" htmlFor="import-mode">
                匯入方式
              </label>
              <select
                id="import-mode"
                value={importMode}
                onChange={(e) => setImportMode(e.target.value)}
              >
                <option value="new">建立新轉盤</option>
                <option value="append" disabled={!wheel}>
                  加入目前轉盤
                </option>
              </select>
              <label className="file-label">
                選擇 TXT / JSON 檔案
                <input
                  type="file"
                  accept=".txt,.json"
                  onChange={(e) => {
                    void readFile(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </label>
              {pendingImport && (
                <div className="import-preview">
                  <p>
                    <strong>{importName}</strong>：{pendingImport.length}{" "}
                    個轉盤、
                    {pendingImport.reduce(
                      (n, w) => n + w.options.length,
                      0
                    )}{" "}
                    個選項
                  </p>
                  <div className="import-preview-actions">
                    <button onClick={confirmImport}>確認匯入</button>
                    <button onClick={() => setPendingImport(null)}>
                      取消
                    </button>
                  </div>
                </div>
              )}

              <h3>匯出備份</h3>
              <div className="export-buttons">
                <button
                  onClick={() =>
                    download(
                      "pickloop-backup.json",
                      JSON.stringify(data, null, 2),
                      "application/json"
                    )
                  }
                >
                  全部轉盤 JSON
                </button>
                <button
                  disabled={!wheel}
                  onClick={() =>
                    wheel &&
                    download(
                      "pickloop-wheel.json",
                      JSON.stringify(
                        { ...data, wheels: [wheel], activeId: wheel.id },
                        null,
                        2
                      ),
                      "application/json"
                    )
                  }
                >
                  目前轉盤 JSON
                </button>
                <button
                  disabled={!wheel}
                  onClick={() =>
                    wheel &&
                    download(
                      "pickloop-options.txt",
                      wheel.options.map((o) => o.name).join("\n"),
                      "text/plain;charset=utf-8"
                    )
                  }
                >
                  目前選項 TXT
                </button>
              </div>
              <p className="muted">
                JSON 保留標籤與停用狀態；TXT 包含全部選項名稱，每行一項。
              </p>

              <label className="field-label" htmlFor="duration">
                轉動時間
              </label>
              <select
                id="duration"
                value={data.settings.duration}
                onChange={(e) =>
                  setData({
                    ...data,
                    settings: { duration: Number(e.target.value) },
                  })
                }
              >
                <option value={2}>快速 · 2 秒</option>
                <option value={4}>剛剛好 · 4 秒</option>
                <option value={6}>多期待一下 · 6 秒</option>
              </select>
            </div>
          </details>
        </fieldset>

        <section className="stage" aria-label="抽選轉盤">
          <div className="stage-title">
            <span className="eyebrow">留一點空間，給意想不到</span>
            <h1>{wheel?.name || "從一個念頭開始"}</h1>
            <p>
              {enabled.length
                ? `${enabled.length} 個可能，讓轉盤幫你選一個。`
                : "在左側加入並啟用選項，就可以開始。"}
            </p>
          </div>

          <div className="wheel-wrap" data-spinning={spinning || undefined}>
            {/* Precision Bezel Calibration Ring */}
            <svg
              className="wheel-bezel"
              viewBox="0 0 440 440"
              aria-hidden="true"
            >
              <circle
                cx="220"
                cy="220"
                r="216"
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="2 6"
              />
              {Array.from({ length: 12 }, (_, idx) => {
                const deg = idx * 30;
                return (
                  <line
                    key={deg}
                    x1="220"
                    y1="2"
                    x2="220"
                    y2="10"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    transform={`rotate(${deg} 220 220)`}
                  />
                );
              })}
            </svg>

            {/* Weighted Jeweler's Pointer Needle */}
            <svg
              className="pointer"
              viewBox="0 0 28 38"
              aria-hidden="true"
            >
              <path
                d="M14 36L3 10C1.8 7.2 3.8 4 7 4H21C24.2 4 26.2 7.2 25 10L14 36Z"
                fill="var(--accent)"
              />
              <circle cx="14" cy="10" r="3.5" fill="var(--surface)" />
            </svg>

            <div className="disc" ref={disc}>
              <svg
                viewBox="0 0 400 400"
                role="img"
                aria-label={`轉盤，${enabled.length} 個可選項目，完整名稱見選項清單`}
              >
                {count === 1 ? (
                  <>
                    <circle cx="200" cy="200" r="196" fill={colors[0]} />
                    <text
                      x="200"
                      y="110"
                      textAnchor="middle"
                      dominantBaseline="middle"
                    >
                      {enabled[0].name.length > 10
                        ? enabled[0].name.slice(0, 9) + "…"
                        : enabled[0].name}
                    </text>
                  </>
                ) : (
                  Array.from({ length: count }, (_, i) => {
                    const a = (i * 2 * Math.PI) / count - Math.PI / 2;
                    const b = ((i + 1) * 2 * Math.PI) / count - Math.PI / 2;
                    const mid = (a + b) / 2;
                    return (
                      <g key={i}>
                        <path
                          d={`M 200 200 L ${200 + 196 * Math.cos(a)} ${
                            200 + 196 * Math.sin(a)
                          } A 196 196 0 ${count === 1 ? 1 : 0} 1 ${
                            200 + 196 * Math.cos(b)
                          } ${200 + 196 * Math.sin(b)} Z`}
                          fill={colors[i % colors.length]}
                          stroke="var(--wheel-line)"
                          strokeWidth="1.5"
                        />
                        {count <= 16 && (
                          <text
                            x={200 + 126 * Math.cos(mid)}
                            y={200 + 126 * Math.sin(mid)}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            transform={`rotate(${
                              (mid * 180) / Math.PI + 90
                            }, ${200 + 126 * Math.cos(mid)}, ${
                              200 + 126 * Math.sin(mid)
                            })`}
                          >
                            {enabled[i].name.length > 7
                              ? enabled[i].name.slice(0, 6) + "…"
                              : enabled[i].name}
                          </text>
                        )}
                        {count > 16 && enabled.length <= 60 && (
                          <text
                            x={200 + 171 * Math.cos(mid)}
                            y={200 + 171 * Math.sin(mid)}
                            textAnchor="middle"
                            dominantBaseline="middle"
                          >
                            {i + 1}
                          </text>
                        )}
                      </g>
                    );
                  })
                )}
                {!count && (
                  <circle
                    cx="200"
                    cy="200"
                    r="196"
                    fill="var(--surface-muted)"
                  />
                )}
              </svg>
            </div>
            <div className="hub" aria-hidden="true">
              念
            </div>
          </div>

          <p className="wheel-hint">
            {enabled.length > 60
              ? "選項較多，盤面以分組色塊呈現；每個啟用選項的抽中機率相同。"
              : enabled.length > 16
              ? "盤面數字對應已啟用選項的順序，完整名稱見清單。"
              : "每個啟用的選項，都有相同機會。"}
          </p>

          <div className="spin-actions">
            <button
              className="spin-button"
              disabled={!enabled.length || spinning}
              onClick={() => void spin()}
            >
              {spinning
                ? "念頭轉動中…"
                : result
                ? "再轉一次 ↻"
                : "轉個念 ↻"}
            </button>
          </div>

          <div
            className={`result ${result ? "has-result" : ""}`}
            role="status"
            aria-live="polite"
          >
            <span>
              {result
                ? "這次，就決定是"
                : spinning
                ? "讓答案慢慢靠近…"
                : "下一個答案，等你轉出來。"}
            </span>
            {result && <strong>{result}</strong>}
            {result && resultId && wheel && (
              <div className="result-actions">
                <button
                  type="button"
                  onClick={() => {
                    updateWheel((w) => ({
                      ...w,
                      options: w.options.map((o) =>
                        o.id === resultId ? { ...o, enabled: false } : o
                      ),
                    }));
                    setMessage(`已暫時停用「${result}」，下次轉動不再抽中。`);
                  }}
                >
                  本輪暫時停用此項
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      <footer>
        <span>PickLoop · 轉個念</span>
        <span>資料僅存於此瀏覽器，記得定期匯出備份。</span>
      </footer>
    </main>
  );
}

import {
  type Data,
  type Option,
  type Wheel,
  DEFAULT_DURATION,
  DEFAULT_OPTION_NAME,
  DEFAULT_WHEEL_NAME,
  MAX_OPTIONS,
  MAX_OPTION_NOTE_LENGTH,
  MAX_WHEELS,
  VALID_DURATIONS,
  makeOptions,
  makeWheel,
  normalizeOptionNote,
  normalizeOptionUrl,
  parseText,
  uid,
  validateData,
} from "./data.ts";

export type MutationOutcome<T extends object = object> =
  | ({ ok: true; data: Data } & T)
  | { ok: false; error: string };

export type ImportMode = "new" | "append" | "replace";

export type ParsedImport = {
  fileName: string;
  wheels: Wheel[];
  duration: number | null;
  totalOptions: number;
};

export type ImportAnalysis = {
  fileName: string;
  currentWheelCount: number;
  currentTotalOptions: number;
  incomingWheelCount: number;
  incomingTotalOptions: number;
  incomingWheelNames: string[];
  duplicateWheelNames: string[];
  newWheelNames: string[];
  canAdd: boolean;
  addError?: string;
  resultingWheelCountIfAdd: number;
  resultingWheelCountIfReplace: number;
};

export type SpinPlan = {
  chosenIndex: number;
  sliceCount: number;
  sectorIndex: number;
  targetAngle: number;
  startAngle: number;
  endAngle: number;
  settledAngle: number;
};

export const MAX_RENDERED_SLICES = 60;
export const SPIN_FULL_TURNS = 6;

export function getActiveWheel(data: Data): Wheel | undefined {
  return data.wheels.find((w) => w.id === data.activeId);
}

export function updateActiveWheel(data: Data, updater: (wheel: Wheel) => Wheel): Data {
  return {
    ...data,
    wheels: data.wheels.map((w) => (w.id === data.activeId ? updater(w) : w)),
  };
}

export function addWheelToData(data: Data, wheel: Wheel = makeWheel()): MutationOutcome<{ wheel: Wheel }> {
  if (data.wheels.length >= MAX_WHEELS) {
    return { ok: false, error: `最多可建立 ${MAX_WHEELS} 個轉盤。` };
  }
  return {
    ok: true,
    wheel,
    data: {
      ...data,
      wheels: [...data.wheels, wheel],
      activeId: wheel.id,
    },
  };
}

export function duplicateActiveWheel(data: Data): MutationOutcome<{ wheel: Wheel }> {
  const wheel = getActiveWheel(data);
  if (!wheel) {
    return { ok: false, error: "找不到可複製的轉盤。" };
  }
  const copy: Wheel = {
    ...wheel,
    id: uid(),
    name: `${wheel.name}（副本）`,
    tags: [...wheel.tags],
    options: wheel.options.map((o) => ({ ...o, id: uid() })),
  };
  return addWheelToData(data, copy);
}

export function deleteActiveWheel(data: Data): Data {
  const rest = data.wheels.filter((w) => w.id !== data.activeId);
  return {
    ...data,
    wheels: rest,
    activeId: rest[0]?.id ?? "",
  };
}

export function renameActiveWheel(data: Data, name: string, normalize = false): Data {
  const nextName = normalize ? name.trim() || DEFAULT_WHEEL_NAME : name;
  return updateActiveWheel(data, (w) => ({ ...w, name: nextName }));
}

export function addOptionsToActiveWheel(
  data: Data,
  names: string[],
  dedupe: boolean
): MutationOutcome<{ addedCount: number; skippedCount: number }> {
  const wheel = getActiveWheel(data);
  if (!wheel) {
    return { ok: false, error: "請先建立一個轉盤。" };
  }
  const cleaned = names.map((n) => n.trim()).filter(Boolean);
  const existing = new Set(wheel.options.map((o) => o.name));
  const additions = dedupe ? [...new Set(cleaned)].filter((n) => !existing.has(n)) : cleaned;

  if (wheel.options.length + additions.length > MAX_OPTIONS) {
    return { ok: false, error: `每個轉盤最多 ${MAX_OPTIONS.toLocaleString()} 個選項。` };
  }

  return {
    ok: true,
    addedCount: additions.length,
    skippedCount: cleaned.length - additions.length,
    data: updateActiveWheel(data, (w) => ({
      ...w,
      options: [...w.options, ...makeOptions(additions)],
    })),
  };
}

export function toggleOptionEnabled(data: Data, optionId: string, forceEnabled?: boolean): Data {
  return updateActiveWheel(data, (w) => ({
    ...w,
    options: w.options.map((o) =>
      o.id === optionId ? { ...o, enabled: forceEnabled ?? !o.enabled } : o
    ),
  }));
}

export function setAllOptionsEnabled(data: Data, enabled: boolean): Data {
  return updateActiveWheel(data, (w) => ({
    ...w,
    options: w.options.map((o) => ({ ...o, enabled })),
  }));
}

export function renameOption(data: Data, optionId: string, name: string, normalize = false): Data {
  const nextName = normalize ? name.trim() || DEFAULT_OPTION_NAME : name;
  return updateActiveWheel(data, (w) => ({
    ...w,
    options: w.options.map((o) => (o.id === optionId ? { ...o, name: nextName } : o)),
  }));
}

export type OptionDetailsPatch = {
  name?: string;
  note?: string;
  url?: string;
};

export function updateOptionDetails(
  data: Data,
  optionId: string,
  patch: OptionDetailsPatch
): MutationOutcome<{ option: Option }> {
  const wheel = getActiveWheel(data);
  if (!wheel) {
    return { ok: false, error: "找不到目前轉盤。" };
  }
  const target = wheel.options.find((o) => o.id === optionId);
  if (!target) {
    return { ok: false, error: "找不到指定的選項。" };
  }

  let nextNote = target.note;
  if (patch.note !== undefined) {
    const cleaned = normalizeOptionNote(patch.note);
    if (cleaned && cleaned.length > MAX_OPTION_NOTE_LENGTH) {
      return {
        ok: false,
        error: `註解文字不可超過 ${MAX_OPTION_NOTE_LENGTH} 字。`,
      };
    }
    nextNote = cleaned;
  }

  let nextUrl = target.url;
  if (patch.url !== undefined) {
    const normalized = normalizeOptionUrl(patch.url);
    if (!normalized.ok) {
      return { ok: false, error: normalized.error };
    }
    nextUrl = normalized.url;
  }

  const nextName =
    patch.name !== undefined ? patch.name.trim() || DEFAULT_OPTION_NAME : target.name;

  const updated: Option = {
    id: target.id,
    name: nextName,
    enabled: target.enabled,
    ...(nextNote ? { note: nextNote } : {}),
    ...(nextUrl ? { url: nextUrl } : {}),
  };

  return {
    ok: true,
    option: updated,
    data: updateActiveWheel(data, (w) => ({
      ...w,
      options: w.options.map((o) => (o.id === optionId ? updated : o)),
    })),
  };
}

export function deleteOption(data: Data, optionId: string): Data {
  return updateActiveWheel(data, (w) => ({
    ...w,
    options: w.options.filter((o) => o.id !== optionId),
  }));
}

export function setSpinDuration(data: Data, duration: number): Data {
  const safeDuration = (VALID_DURATIONS as readonly number[]).includes(duration)
    ? duration
    : DEFAULT_DURATION;
  return { ...data, settings: { duration: safeDuration } };
}

export function parseImportContent(
  fileName: string,
  rawText: string,
  options: { separated: boolean; dedupe: boolean }
): ParsedImport {
  const text = rawText.replace(/^\uFEFF/, "");
  let wheels: Wheel[];
  let duration: number | null = null;

  if (/\.json$/i.test(fileName)) {
    const backup = validateData(JSON.parse(text));
    wheels = backup.wheels;
    duration = backup.settings.duration;
  } else if (/\.txt$/i.test(fileName)) {
    const names = parseText(text, options.separated, options.dedupe);
    if (names.length > MAX_OPTIONS) {
      throw new Error(`每個轉盤最多 ${MAX_OPTIONS.toLocaleString()} 個選項。`);
    }
    wheels = [makeWheel(fileName.replace(/\.txt$/i, "") || DEFAULT_WHEEL_NAME, names)];
  } else {
    throw new Error("請選擇 .txt 或 .json 檔案。");
  }

  if (!wheels.length) {
    throw new Error("檔案中沒有轉盤。");
  }

  return {
    fileName,
    wheels,
    duration,
    totalOptions: wheels.reduce((sum, w) => sum + w.options.length, 0),
  };
}

export function analyzeImportAgainstData(
  data: Data,
  payload: ParsedImport
): ImportAnalysis {
  const existingNames = new Set(data.wheels.map((w) => w.name.trim()));
  const duplicateSeen = new Set<string>();
  const duplicateWheelNames: string[] = [];
  const newWheelNames: string[] = [];
  const incomingWheelNames: string[] = [];

  for (const w of payload.wheels) {
    const normalized = w.name.trim() || DEFAULT_WHEEL_NAME;
    incomingWheelNames.push(normalized);
    if (existingNames.has(normalized)) {
      if (!duplicateSeen.has(normalized)) {
        duplicateSeen.add(normalized);
        duplicateWheelNames.push(normalized);
      }
    } else {
      newWheelNames.push(normalized);
    }
  }

  const currentWheelCount = data.wheels.length;
  const currentTotalOptions = data.wheels.reduce((sum, w) => sum + w.options.length, 0);
  const incomingWheelCount = payload.wheels.length;
  const resultingWheelCountIfAdd = currentWheelCount + incomingWheelCount;
  const canAdd = resultingWheelCountIfAdd <= MAX_WHEELS;

  return {
    fileName: payload.fileName,
    currentWheelCount,
    currentTotalOptions,
    incomingWheelCount,
    incomingTotalOptions: payload.totalOptions,
    incomingWheelNames,
    duplicateWheelNames,
    newWheelNames,
    canAdd,
    ...(canAdd ? {} : { addError: `加入後將超過上限（最多 ${MAX_WHEELS} 個轉盤）。` }),
    resultingWheelCountIfAdd,
    resultingWheelCountIfReplace: incomingWheelCount,
  };
}

export function applyImportToData(
  data: Data,
  payload: ParsedImport,
  mode: ImportMode,
  options: { dedupe: boolean }
): MutationOutcome {
  if (mode === "append") {
    const wheel = getActiveWheel(data);
    if (!wheel) {
      return { ok: false, error: "請先建立一個轉盤。" };
    }
    const incoming: Option[] = payload.wheels.flatMap((w) => w.options);
    const seen = new Set(wheel.options.map((o) => o.name));
    const additions = incoming
      .filter((o) => {
        if (options.dedupe && seen.has(o.name)) return false;
        seen.add(o.name);
        return true;
      })
      .map((o) => ({ ...o, id: uid() }));

    if (wheel.options.length + additions.length > MAX_OPTIONS) {
      return { ok: false, error: `合併後超過 ${MAX_OPTIONS.toLocaleString()} 個選項。` };
    }
    return {
      ok: true,
      data: updateActiveWheel(data, (w) => ({
        ...w,
        options: [...w.options, ...additions],
      })),
    };
  }

  if (mode === "replace") {
    if (payload.wheels.length > MAX_WHEELS) {
      return { ok: false, error: `匯入後超過 ${MAX_WHEELS} 個轉盤。` };
    }
    const copies = payload.wheels.map((w) => ({
      ...w,
      id: uid(),
      tags: [...w.tags],
      options: w.options.map((o) => ({ ...o, id: uid() })),
    }));
    return {
      ok: true,
      data: {
        ...data,
        wheels: copies,
        activeId: copies[0].id,
        settings: payload.duration === null ? data.settings : { duration: payload.duration },
      },
    };
  }

  if (data.wheels.length + payload.wheels.length > MAX_WHEELS) {
    return { ok: false, error: `匯入後超過 ${MAX_WHEELS} 個轉盤。` };
  }

  const copies = payload.wheels.map((w) => ({
    ...w,
    id: uid(),
    tags: [...w.tags],
    options: w.options.map((o) => ({ ...o, id: uid() })),
  }));

  return {
    ok: true,
    data: {
      ...data,
      wheels: [...data.wheels, ...copies],
      activeId: copies[0].id,
      settings: payload.duration === null ? data.settings : { duration: payload.duration },
    },
  };
}

export function serializeAllBackup(data: Data): string {
  return JSON.stringify(data, null, 2);
}

export function serializeWheelBackup(data: Data, wheel: Wheel): string {
  return JSON.stringify({ ...data, wheels: [wheel], activeId: wheel.id }, null, 2);
}

export function serializeOptionsTxt(wheel: Wheel): string {
  return wheel.options.map((o) => o.name).join("\n");
}

export function getSpinTurnsForDuration(durationSeconds: number): number {
  if (durationSeconds <= 2) return 5;
  if (durationSeconds <= 4) return 9;
  if (durationSeconds <= 6) return 13;
  if (durationSeconds <= 8) return 17;
  return 24;
}

export function computeSpinPlan(
  enabledCount: number,
  currentAngle: number,
  chosenIndex: number,
  turns = SPIN_FULL_TURNS
): SpinPlan {
  if (!Number.isInteger(enabledCount) || enabledCount < 1) {
    throw new Error("至少需要 1 個啟用選項。");
  }
  if (!Number.isInteger(chosenIndex) || chosenIndex < 0 || chosenIndex >= enabledCount) {
    throw new Error("抽選索引超出範圍。");
  }
  const sliceCount = Math.min(enabledCount, MAX_RENDERED_SLICES);
  const sectorIndex = Math.floor((chosenIndex * sliceCount) / enabledCount);
  const targetAngle = 360 - ((sectorIndex + 0.5) * 360) / sliceCount;
  const normalizedStart = ((currentAngle % 360) + 360) % 360;
  const delta = (targetAngle - normalizedStart + 360) % 360;
  const endAngle = currentAngle + 360 * turns + delta;
  const settledAngle = ((endAngle % 360) + 360) % 360;

  return {
    chosenIndex,
    sliceCount,
    sectorIndex,
    targetAngle,
    startAngle: currentAngle,
    endAngle,
    settledAngle,
  };
}

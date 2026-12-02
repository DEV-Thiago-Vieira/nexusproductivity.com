type PreferenceStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const KEY = "nexus:goal-history-hidden";

export function historyHidden(storage: PreferenceStorage): boolean {
  try {
    return storage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setHistoryHidden(storage: PreferenceStorage, hidden: boolean) {
  try {
    if (hidden) storage.setItem(KEY, "1");
    else storage.removeItem(KEY);
  } catch {
    return;
  }
}

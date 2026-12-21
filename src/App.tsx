import { useCallback, useEffect, useRef, useState } from "react";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

import { useNameConflictGuard } from "./addItem";
import { fetchFavicon, isElevated, isTauri, pickIconFromPath, quitApp, saveData } from "./api";
import { AboutView } from "./components/AboutView";
import { ContextMenuProvider } from "./components/ContextMenu";
import { CloseBehaviorDialog } from "./components/CloseBehaviorDialog";
import { ContentHeader } from "./components/ContentHeader";
import { useItemClipboard } from "./components/ItemCard";
import { DataView } from "./components/DataView";
import { ItemGrid } from "./components/ItemGrid";
import { ReminderView } from "./components/ReminderView";
import { Sidebar } from "./components/Sidebar";
import { SubCategoryBar } from "./components/SubCategoryBar";
import { TitleBar } from "./components/TitleBar";
import { VaultView } from "./components/VaultView";
import { AppProvider, useApp } from "./store";
import { ALL_CATEGORY_ID, FAVORITES_CATEGORY_ID } from "./types";
import type { DroppedEntry, IconData, Item } from "./types";
import { UiProvider } from "./ui";
import { uid } from "./util";

/**
 * 整体骨架与参考文档一致：
 * 顶部自定义标题栏（左上角应用名 -> 菜单，右上角窗口按钮），
 * 左侧 A 列分类栏，右侧依次是二级分类胶囊行与内容区。
 */
function Shell() {
  const {
    ready,
    view,
    setView,
    toast,
    data,
    addItem,
    selectedCategoryId,
    selectedSubCategoryId,
    vaultUnlocked,
    showToast,
    setCloseBehavior,
  } = useApp();
  const guard = useNameConflictGuard();
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const closeBehaviorRef = useRef(data.settings.closeBehavior);
  useItemClipboard(view === "vault" && vaultUnlocked);

  /** 从资源管理器拖进来的文件：Rust 已解析好快捷方式，这里取图标并建条目 */
  const handleDropped = useCallback(
    async (entries: DroppedEntry[]) => {
      if (!entries.length) return;
      // 隐藏页与收藏夹都支持「就地添加」，其余视图拖进来先回主视图
      const intoVault = view === "vault" && vaultUnlocked;
      const intoFavorites = view === "main" && selectedCategoryId === FAVORITES_CATEGORY_ID;
      if (!intoVault && !intoFavorites) setView("main");
      const inCategory =
        selectedCategoryId !== ALL_CATEGORY_ID && selectedCategoryId !== FAVORITES_CATEGORY_ID;
      let order = data.items.reduce((max, item) => Math.max(max, item.order + 1), 0);
      const items: Item[] = [];
      for (const entry of entries) {
        let icon: IconData | null = null;
        try {
          icon =
            entry.kind === "url"
              ? await fetchFavicon(entry.target)
              : await pickIconFromPath(entry.target);
        } catch {
          icon = null;
        }
        items.push({
          id: uid(),
          name: entry.name,
          description: "",
          kind: entry.kind === "url" ? "url" : entry.kind === "file" ? "file" : "app",
          target: entry.target,
          categoryIds: inCategory ? [selectedCategoryId] : [],
          // 二级分类只属于一个一级分类，选中的那个就是目标
          subcategoryIds: inCategory && selectedSubCategoryId ? [selectedSubCategoryId] : [],
          // 在收藏夹页面拖入的条目直接是收藏状态
          favorite: intoFavorites,
          hidden: intoVault,
          icon,
          order: order++,
          createdAt: Date.now(),
        });
      }
      // 一次拖进好几个时，重名的一次问完再统一写入
      guard(items, () => {
        for (const item of items) addItem(item);
        showToast(
          intoVault
            ? `已把 ${items.length} 个条目加进「隐藏的元素」`
            : intoFavorites
              ? `已把 ${items.length} 个条目加进收藏夹`
              : `已从拖入的文件添加 ${items.length} 个条目`,
        );
      });
    },
    [
      addItem,
      data.items,
      guard,
      selectedCategoryId,
      selectedSubCategoryId,
      setView,
      showToast,
      view,
      vaultUnlocked,
    ],
  );

  useEffect(() => {
    if (!isTauri()) return;
    let alive = true;
    let unlisten: (() => void) | undefined;
    void listen<DroppedEntry[]>("files-dropped", (event) => {
      void handleDropped(event.payload);
    }).then((fn) => {
      if (alive) unlisten = fn;
      else fn();
    });
    return () => {
      alive = false;
      unlisten?.();
    };
  }, [handleDropped]);

  // 以管理员身份运行时，Windows 会用 UIPI 拦掉「从资源管理器拖文件进来」，
  // 界面上只会得到一个禁止图标、松手也没反应 —— 启动时说清楚，别让人以为是坏了
  useEffect(() => {
    if (!ready || !isTauri()) return;
    let alive = true;
    void isElevated().then((elevated) => {
      if (alive && elevated) {
        showToast(
          "当前以管理员身份运行：从资源管理器拖入文件会被 Windows 拦截，建议取消「以管理员身份运行」后重开",
          8000,
        );
      }
    });
    return () => {
      alive = false;
    };
  }, [ready, showToast]);

  useEffect(() => {
    closeBehaviorRef.current = data.settings.closeBehavior;
  }, [data.settings.closeBehavior]);

  // 关闭主窗口：按设置询问 / 隐藏到托盘 / 彻底退出
  useEffect(() => {
    if (!ready || !isTauri()) return;
    let alive = true;
    let unlisten: (() => void) | undefined;
    const win = getCurrentWindow();
    void win
      .onCloseRequested((event) => {
        event.preventDefault();
        const behavior = closeBehaviorRef.current;
        if (behavior === "tray") {
          void win.hide();
        } else if (behavior === "quit") {
          void quitApp();
        } else {
          setCloseDialogOpen(true);
        }
      })
      .then((fn) => {
        if (alive) unlisten = fn;
        else fn();
      });
    return () => {
      alive = false;
      unlisten?.();
    };
  }, [ready]);

  const handleCloseChoice = async (behavior: "tray" | "quit", remember: boolean) => {
    if (remember) {
      setCloseBehavior(behavior);
      try {
        await saveData({
          ...data,
          settings: { ...data.settings, closeBehavior: behavior },
        });
      } catch {
        /* 保存失败不阻止本次关闭 */
      }
    }
    setCloseDialogOpen(false);
    if (behavior === "tray") {
      if (isTauri()) await getCurrentWindow().hide();
    } else {
      await quitApp();
    }
  };

  // Esc 返回主视图；有弹窗开着时交给弹窗自己处理
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.querySelector(".modal-backdrop, .context-menu, .settings-backdrop, .dawn-palette-backdrop")) return;
      if (view !== "main") setView("main");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, setView]);

  return (
    <div className="app">
      <TitleBar />
      <div className="app-body">
        <Sidebar />
        <main className="content">
          {view === "main" ? <ContentHeader /> : null}
          {/* 二级分类胶囊属于分类筛选，隐藏页是独立页面，这里只在主视图显示 */}
          {view === "main" ? <SubCategoryBar /> : null}
          {view === "main" ? <ItemGrid /> : null}
          {view === "reminder" ? <ReminderView /> : null}
          {view === "vault" ? <VaultView /> : null}
          {view === "data" ? <DataView /> : null}
          {view === "about" ? <AboutView /> : null}
        </main>
      </div>
      {toast ? <div className="toast">{toast}</div> : null}
      {closeDialogOpen ? (
        <CloseBehaviorDialog
          onCancel={() => setCloseDialogOpen(false)}
          onChoose={(behavior, remember) => {
            void handleCloseChoice(behavior, remember);
          }}
        />
      ) : null}
      {!ready ? <div className="boot">正在载入数据…</div> : null}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <UiProvider>
        <ContextMenuProvider>
          <Shell />
        </ContextMenuProvider>
      </UiProvider>
    </AppProvider>
  );
}

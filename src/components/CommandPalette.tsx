import { useEffect, useMemo, useRef, useState } from "react";

import { openItem } from "../api";
import { useApp } from "../store";
import { ALL_CATEGORY_ID, FAVORITES_CATEGORY_ID } from "../types";
import type { Item } from "../types";
import { IconSearch, IconStar } from "./Icons";

/**
 * 命令面板（交互参考 DawnUI · Command Search）：
 * 输入后按方向键选择、回车执行；可以切页、打开主题设置，也能直接搜索并打开条目。
 */
interface Command {
  id: string;
  label: string;
  hint: string;
  run: () => void;
}

export function CommandPalette({
  open,
  onClose,
  onOpenSettings,
  onNavigate,
}: {
  open: boolean;
  onClose: () => void;
  onOpenSettings: (tab: "general" | "reminder" | "data" | "theme") => void;
  onNavigate?: () => void;
}) {
  const { data, setView, selectCategory, setSearchQuery, showToast } = useApp();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setSelected(0);
    window.setTimeout(() => inputRef.current?.focus(), 30);
  }, [open]);

  const commands = useMemo<Command[]>(() => {
    const leaveSettings = () => onNavigate?.();
    const focusSearch = () => {
      window.setTimeout(() => {
        document.querySelector<HTMLInputElement>(".titlebar-search-input")?.focus();
      }, 30);
    };
    return [
      {
        id: "search",
        label: "搜索条目",
        hint: "聚焦顶部搜索框（Ctrl+F）",
        run: () => {
          leaveSettings();
          setView("main");
          focusSearch();
        },
      },
      {
        id: "all",
        label: "全部条目",
        hint: "返回全部条目",
        run: () => {
          leaveSettings();
          setView("main");
          setSearchQuery("");
          selectCategory(ALL_CATEGORY_ID);
        },
      },
      {
        id: "favorites",
        label: "收藏夹",
        hint: "查看已收藏条目",
        run: () => {
          leaveSettings();
          setView("main");
          setSearchQuery("");
          selectCategory(FAVORITES_CATEGORY_ID);
        },
      },
      {
        id: "theme",
        label: "主题设置",
        hint: "在设置中切换浅色 / 深色与模板主题",
        run: () => onOpenSettings("theme"),
      },
      {
        id: "reminder",
        label: "提醒",
        hint: "在设置中检查路径异常",
        run: () => onOpenSettings("reminder"),
      },
      {
        id: "vault",
        label: "隐藏的元素",
        hint: "打开隐藏区",
        run: () => {
          leaveSettings();
          setView("vault");
        },
      },
      {
        id: "data",
        label: "数据管理",
        hint: "在设置中备份、恢复与维护",
        run: () => onOpenSettings("data"),
      },
      {
        id: "about",
        label: "关于",
        hint: "版本与项目信息",
        run: () => {
          leaveSettings();
          setView("about");
        },
      },
    ];
  }, [onOpenSettings, onNavigate, selectCategory, setSearchQuery, setView]);

  const normalized = query.trim().toLowerCase();
  const filteredCommands = commands.filter((command) =>
    `${command.label} ${command.hint}`.toLowerCase().includes(normalized),
  );
  const itemResults = useMemo(() => {
    if (!normalized) return [] as Item[];
    return data.items
      .filter((item) => !item.hidden)
      .filter((item) => `${item.name} ${item.description} ${item.target}`.toLowerCase().includes(normalized))
      .slice(0, 8);
  }, [data.items, normalized]);

  const results = useMemo(
    () => [
      ...filteredCommands.map((command) => ({ kind: "command" as const, command })),
      ...itemResults.map((item) => ({ kind: "item" as const, item })),
    ],
    [filteredCommands, itemResults],
  );

  useEffect(() => {
    if (selected >= results.length) setSelected(0);
  }, [results.length, selected]);

  if (!open) return null;

  const runIndex = (index: number) => {
    const result = results[index];
    if (!result) return;
    onClose();
    if (result.kind === "command") {
      result.command.run();
    } else {
      onNavigate?.();
      void openItem(result.item.kind, result.item.target).catch((error) => {
        showToast(typeof error === "string" ? error : "打开失败，请稍后重试");
      });
    }
  };

  return (
    <div
      className="dawn-palette-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="dawn-palette" role="dialog" aria-modal="true" aria-label="命令面板">
        <div className="dawn-palette-input">
          <IconSearch size={15} />
          <input
            ref={inputRef}
            value={query}
            placeholder="搜索命令或条目…"
            aria-label="搜索命令或条目"
            autoComplete="off"
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                if (results.length) setSelected((selected + 1) % results.length);
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                if (results.length) setSelected((selected - 1 + results.length) % results.length);
              } else if (event.key === "Enter") {
                event.preventDefault();
                runIndex(selected);
              } else if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              }
            }}
          />
          <span className="dawn-palette-hint">↑ ↓ 选择 · Enter 执行 · Esc 关闭</span>
        </div>
        <div className="dawn-palette-list" role="listbox">
          {results.length === 0 ? (
            <p className="dawn-palette-empty">没有匹配的命令或条目</p>
          ) : (
            results.map((result, index) => {
              const active = index === selected;
              if (result.kind === "command") {
                return (
                  <button
                    key={result.command.id}
                    type="button"
                    role="option"
                    aria-selected={active}
                    className={`dawn-palette-row${active ? " is-active" : ""}`}
                    onMouseEnter={() => setSelected(index)}
                    onClick={() => runIndex(index)}
                  >
                    <span className="dawn-palette-row-main">
                      <span className="dawn-palette-row-label">{result.command.label}</span>
                      <span className="dawn-palette-row-hint">{result.command.hint}</span>
                    </span>
                    <span className="dawn-palette-row-kind">命令</span>
                  </button>
                );
              }
              return (
                <button
                  key={result.item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  className={`dawn-palette-row${active ? " is-active" : ""}`}
                  onMouseEnter={() => setSelected(index)}
                  onClick={() => runIndex(index)}
                >
                  <span className="dawn-palette-row-main">
                    <span className="dawn-palette-row-label">{result.item.name}</span>
                    <span className="dawn-palette-row-hint">
                      {result.item.description.trim() || result.item.target}
                    </span>
                  </span>
                  {result.item.favorite ? <IconStar size={12} filled /> : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

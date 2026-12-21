import { useEffect } from "react";

import { useApp } from "../store";
import type { CloseBehavior } from "../types";
import { DataView } from "./DataView";
import { IconCommand, IconGrid, IconX } from "./Icons";
import { ReminderView } from "./ReminderView";
import { ThemePicker } from "./ThemeDialog";

export type SettingsTab = "general" | "reminder" | "data" | "theme";

const TABS: Array<{ key: SettingsTab; label: string }> = [
  { key: "general", label: "常规设置" },
  { key: "reminder", label: "提醒" },
  { key: "data", label: "数据管理" },
  { key: "theme", label: "主题" },
];

const CLOSE_OPTIONS: Array<{ value: CloseBehavior; label: string; hint: string }> = [
  { value: "ask", label: "每次询问", hint: "关闭主窗口时弹出选择" },
  { value: "tray", label: "隐藏到托盘", hint: "程序继续在系统托盘运行" },
  { value: "quit", label: "彻底关闭", hint: "退出程序并移除托盘图标" },
];

export function SettingsDialog({
  tab,
  onTabChange,
  onClose,
  onOpenPalette,
}: {
  tab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  onClose: () => void;
  onOpenPalette: () => void;
}) {
  const { data, setTheme, setCloseBehavior } = useApp();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.querySelector(".dawn-palette-backdrop, .modal-backdrop")) return;
      event.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="settings-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="settings-dialog" role="dialog" aria-modal="true" aria-label="设置">
        <header className="settings-head">
          <h3>设置</h3>
          <div className="settings-head-actions">
            <button type="button" className="settings-palette-button" onClick={onOpenPalette}>
              <IconCommand size={13} />
              <span>命令面板</span>
              <kbd>Ctrl+K</kbd>
            </button>
            <button type="button" className="icon-button" onClick={onClose} aria-label="关闭设置">
              <IconX size={14} />
            </button>
          </div>
        </header>
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="设置分类">
            {TABS.map((item) => {
              const active = item.key === tab;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={`settings-nav-item${active ? " is-active" : ""}`}
                  aria-current={active ? "page" : undefined}
                  onClick={() => onTabChange(item.key)}
                >
                  <IconGrid size={14} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          <div className="settings-content">
            {tab === "general" ? (
              <section className="settings-section">
                <h4>窗口与托盘</h4>
                <p className="settings-section-desc">
                  关闭主窗口时如何处理。选择「隐藏到托盘」后，程序会继续在后台运行，可从系统托盘图标重新显示主窗口。
                </p>
                <div className="settings-choice-list" role="radiogroup" aria-label="关闭主窗口时">
                  {CLOSE_OPTIONS.map((option) => {
                    const active = data.settings.closeBehavior === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        className={`settings-choice${active ? " is-active" : ""}`}
                        onClick={() => setCloseBehavior(option.value)}
                      >
                        <span className="settings-choice-radio" aria-hidden="true" />
                        <span className="settings-choice-copy">
                          <strong>{option.label}</strong>
                          <small>{option.hint}</small>
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="settings-note">
                  托盘菜单提供「显示主窗口」和「退出快捷管理」；左键单击或双击托盘图标也可以恢复窗口。
                </p>
              </section>
            ) : null}
            {tab === "reminder" ? (
              <div className="settings-embed">
                <ReminderView />
              </div>
            ) : null}
            {tab === "data" ? (
              <div className="settings-embed">
                <DataView />
              </div>
            ) : null}
            {tab === "theme" ? (
              <div className="settings-embed is-theme">
                <ThemePicker current={data.settings.theme} onSelect={setTheme} />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

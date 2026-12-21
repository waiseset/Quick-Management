import type { Theme } from "../types";
import { Modal } from "./Modal";

/** 主题选择：浅色与深色两大类，共 12 套主题。 */
interface ThemeOption {
  value: Theme;
  label: string;
  tag: string;
  group: "浅色" | "深色";
  preview: string;
  dots: string[];
  ink: string;
}

const OPTIONS: ThemeOption[] = [
  {
    value: "light",
    label: "晨雾",
    tag: "清爽",
    group: "浅色",
    preview: "linear-gradient(135deg, #ffffff, #eef2f9)",
    dots: ["#2563eb", "#8b5cf6", "#e2e8f0"],
    ink: "#111827",
  },
  {
    value: "pet",
    label: "暖杏",
    tag: "奶油橙",
    group: "浅色",
    preview: "linear-gradient(135deg, #fff7f0, #ffe1d1)",
    dots: ["#f97316", "#f43f5e", "#2dd4bf"],
    ink: "#241a14",
  },
  {
    value: "edu",
    label: "青芽",
    tag: "奶油绿",
    group: "浅色",
    preview: "linear-gradient(135deg, #fdf6ec, #dff7e6)",
    dots: ["#16a34a", "#22c55e", "#1f2937"],
    ink: "#1f2937",
  },
  {
    value: "luxury",
    label: "墨韵",
    tag: "米白衬线",
    group: "浅色",
    preview: "linear-gradient(135deg, #f4efe6, #e7dccb)",
    dots: ["#171512", "#8a6d3b", "#d9cfbf"],
    ink: "#171512",
  },
  {
    value: "saas",
    label: "星云",
    tag: "蓝紫",
    group: "浅色",
    preview: "linear-gradient(135deg, #f8f9ff, #e7e6ff)",
    dots: ["#3b82f6", "#7c3aed", "#22c55e"],
    ink: "#111827",
  },
  {
    value: "day",
    label: "纸白",
    tag: "纸墨",
    group: "浅色",
    preview: "#f2f0e9",
    dots: ["#2f5d50", "#1e211d", "#d9d5ca"],
    ink: "#1e211d",
  },
  {
    value: "dslight",
    label: "霜灰",
    tag: "石墨",
    group: "浅色",
    preview: "#f0f0f0",
    dots: ["#4d6bfe", "#f08a3c", "#d9d9d9"],
    ink: "#1f1f1f",
  },
  {
    value: "dark",
    label: "夜深",
    tag: "沉静",
    group: "深色",
    preview: "linear-gradient(135deg, #0b1018, #1b2740)",
    dots: ["#60a5fa", "#8b5cf6", "#22304a"],
    ink: "#f1f5fb",
  },
  {
    value: "fintech",
    label: "霓虹",
    tag: "霓虹绿",
    group: "深色",
    preview: "linear-gradient(135deg, #050b18, #0c2a22)",
    dots: ["#22ff88", "#22d3ee", "#0e1a33"],
    ink: "#f0fdf4",
  },
  {
    value: "night",
    label: "炭墨",
    tag: "墨炭",
    group: "深色",
    preview: "#111210",
    dots: ["#c7a27a", "#f0ede3", "#2b2c27"],
    ink: "#f0ede3",
  },
  {
    value: "dsdark",
    label: "玄灰",
    tag: "石墨",
    group: "深色",
    preview: "#202020",
    dots: ["#4d6bfe", "#f08a3c", "#383838"],
    ink: "#f0f0f0",
  },
  {
    value: "moss",
    label: "苔影",
    tag: "灰绿",
    group: "深色",
    preview: "#202220",
    dots: ["#727b6e", "#a7b0a3", "#383b36"],
    ink: "#f0f0f0",
  },
];

export function ThemePicker({
  current,
  onSelect,
}: {
  current: Theme;
  onSelect: (theme: Theme) => void;
}) {
  const renderGroup = (group: ThemeOption["group"]) => (
    <div className="theme-column">
      <span className="theme-section-label">{group}</span>
      {OPTIONS.filter((option) => option.group === group).map((option) => {
        const active = option.value === current;
        return (
          <button
            key={option.value}
            type="button"
            className={`theme-card${active ? " is-active" : ""}`}
            aria-pressed={active}
            onClick={() => onSelect(option.value)}
          >
            <span className="theme-preview" style={{ background: option.preview }}>
              <span className="theme-preview-bar" style={{ background: option.dots[0] }} />
              <span className="theme-preview-row">
                {option.dots.map((dot) => (
                  <span key={dot} className="theme-preview-dot" style={{ background: dot }} />
                ))}
              </span>
            </span>
            <span className="theme-preview-name">
              <span>
                {option.label}
                <span className="theme-preview-tag"> · {option.tag}</span>
              </span>
              {active ? (
                <span className="theme-check" aria-hidden="true">
                  <svg width="9" height="9" viewBox="0 0 10 10">
                    <path d="m1.4 5.2 2.2 2.2 4.9-4.9" fill="none" stroke="currentColor" strokeWidth="1.6" />
                  </svg>
                </span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );

  return (
    <>
      <p className="dialog-description">
        选择界面外观。主题按浅色与深色两大类整理，所有主题共用同一套布局和交互；新增的「苔影」以灰绿色 727B6E 为强调色。
      </p>
      <div className="theme-grid">
        {renderGroup("浅色")}
        {renderGroup("深色")}
      </div>
    </>
  );
}

export function ThemeDialog({
  current,
  onSelect,
  onClose,
}: {
  current: Theme;
  onSelect: (theme: Theme) => void;
  onClose: () => void;
}) {
  return (
    <Modal
      title="主题"
      width={560}
      onClose={onClose}
      footer={
        <>
          <div className="modal-foot-spacer" />
          <button type="button" className="btn btn-primary" onClick={onClose}>
            完成
          </button>
        </>
      }
    >
      <ThemePicker current={current} onSelect={onSelect} />
    </Modal>
  );
}

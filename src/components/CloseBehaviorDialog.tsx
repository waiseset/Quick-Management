import { useState } from "react";

import type { CloseBehavior } from "../types";
import { Modal } from "./Modal";

export function CloseBehaviorDialog({
  onCancel,
  onChoose,
}: {
  onCancel: () => void;
  onChoose: (behavior: Exclude<CloseBehavior, "ask">, remember: boolean) => void;
}) {
  const [remember, setRemember] = useState(false);

  return (
    <Modal
      title="关闭快捷管理"
      width={430}
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-danger-soft"
            onClick={() => onChoose("quit", remember)}
          >
            彻底关闭
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onChoose("tray", remember)}
          >
            隐藏到托盘
          </button>
        </>
      }
    >
      <p className="dialog-description">
        选择关闭主窗口后的行为。隐藏到托盘时程序继续运行，可从托盘图标或再次启动程序恢复窗口。
      </p>
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <span>不再询问，记住这次选择（可在设置中更改）</span>
      </label>
    </Modal>
  );
}

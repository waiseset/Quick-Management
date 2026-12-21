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
  const [choice, setChoice] = useState<Exclude<CloseBehavior, "ask">>("tray");

  return (
    <Modal
      title="点击关闭按钮以后："
      width={392}
      className="close-behavior-modal"
      onClose={onCancel}
      footer={
        <>
          <button type="button" className="btn" onClick={onCancel}>
            取消
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onChoose(choice, remember)}
          >
            确定
          </button>
        </>
      }
    >
      <div className="close-behavior-options" role="radiogroup" aria-label="关闭主窗口时">
        <button
          type="button"
          role="radio"
          aria-checked={choice === "tray"}
          className={`close-behavior-option${choice === "tray" ? " is-active" : ""}`}
          onClick={() => setChoice("tray")}
        >
          <span className="close-behavior-radio" aria-hidden="true" />
          <span>最小化到系统托盘</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={choice === "quit"}
          className={`close-behavior-option${choice === "quit" ? " is-active" : ""}`}
          onClick={() => setChoice("quit")}
        >
          <span className="close-behavior-radio" aria-hidden="true" />
          <span>关闭应用</span>
        </button>
      </div>
      <label className="checkbox-row close-behavior-remember">
        <input
          type="checkbox"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
        />
        <span>不再提示</span>
      </label>
    </Modal>
  );
}

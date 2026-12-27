import { useState } from "react";
import { money, type Text, type Mode } from "./strings";

type Props = {
  t: Text;
  mode: Mode;
  label: string;
  reason: string;
  score?: number;
  cost?: number;
  period: string;
};
export function Share({ t, mode, label, reason, score, cost, period }: Props) {
  const [item, setItem] = useState("");
  const [detail, setDetail] = useState("");
  const [error, setError] = useState(false);
  async function exportCard(share: boolean) {
    setError(false);
    try {
      await document.fonts.ready;
      const canvas = document.createElement("canvas");
      canvas.width = 1080;
      const ctx = canvas.getContext("2d")!;
      const ink = mode === "business" ? "#174b45" : "#731e35";
      const lines: { y: number; text: string; font: string }[] = [];
      let y = 150;
      function add(text: string, size: number, bold = false) {
        const font = (bold ? "bold " : "") + size + "px system-ui, sans-serif";
        ctx.font = font;
        let line = "";
        for (const { segment } of new Intl.Segmenter(undefined, {
          granularity: "word",
        }).segment(text.replace(/\s+/g, " "))) {
          if (ctx.measureText(line + segment).width > 860 && line.trim()) {
            lines.push({ y, text: line.trim(), font });
            y += size * 1.6;
            line = "";
          }
          line += segment;
        }
        if (line.trim()) lines.push({ y, text: line.trim(), font });
        y += size * 1.6 + 30;
      }
      add("⚖  Kharcha Court", 58, true);
      add(t(mode), 40);
      add(
        [item.trim(), cost ? money(cost) : ""].filter(Boolean).join(" · "),
        48,
      );
      add(label, 78, true);
      if (score !== undefined) add(t("score") + " · " + score + "/100", 38);
      if (period) add(t("payback") + " · " + period, 38);
      if (detail.trim()) add(detail, 40);
      add(t("title") + " " + t("tag"), 36, true);
      canvas.height = Math.ceil(y + 60);
      ctx.fillStyle = "#fff8e9";
      ctx.fillRect(0, 0, 1080, canvas.height);
      ctx.strokeStyle = "#b78c47";
      ctx.lineWidth = 5;
      ctx.strokeRect(45, 45, 990, canvas.height - 90);
      ctx.fillStyle = ink;
      ctx.textAlign = "center";
      for (const l of lines) {
        ctx.font = l.font;
        ctx.fillText(l.text, 540, l.y, 880);
      }
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve),
      );
      if (!blob) throw Error();
      const file = new File([blob], "kharcha-court.png", { type: "image/png" });
      if (share && navigator.canShare?.({ files: [file] }))
        await navigator.share({ files: [file] });
      else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setError(true);
    }
  }
  return (
    <details>
      <summary>{t("share")}</summary>
      <p>{t("public")}</p>
      <label>
        {t("item")}
        <input
          maxLength={48}
          value={item}
          onChange={(e) => setItem(e.target.value)}
        />
      </label>
      <label>
        {t("reason")}
        <textarea
          maxLength={500}
          value={detail}
          onChange={(e) => setDetail(e.target.value)}
        />
      </label>
      <button onClick={() => setDetail(reason)}>{t("copy")}</button>
      <button className="primary" onClick={() => exportCard(true)}>
        {t("share")}
      </button>
      <button onClick={() => exportCard(false)}>{t("download")}</button>
      {error && <p role="alert">{t("shareFail")}</p>}
    </details>
  );
}

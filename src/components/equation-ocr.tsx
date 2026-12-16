"use client";

import { useRef, useState } from "react";
import MathText from "@/components/math-text";

type Props = { onInsert: (value: string) => void; disabled?: boolean };

export default function EquationOcr({ onInsert, disabled = false }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function chooseFile(next: File | undefined) {
    if (!next) return;
    setError(""); setOutput("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(next.type)) { setError("Chỉ hỗ trợ ảnh JPG, PNG hoặc WEBP."); return; }
    if (next.size > 6 * 1024 * 1024) { setError("Ảnh vượt quá 6 MB. Hãy giảm dung lượng hoặc cắt vùng công thức."); return; }
    if (preview) URL.revokeObjectURL(preview);
    setFile(next); setPreview(URL.createObjectURL(next));
  }

  async function recognize() {
    if (!file) return;
    setBusy(true); setError(""); setOutput("");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(new Error("Không đọc được tệp ảnh."));
        reader.onload = () => resolve(String(reader.result).split(",")[1] ?? "");
        reader.readAsDataURL(file);
      });
      const response = await fetch("/api/equation-ocr", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image: base64, mimeType: file.type }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Không nhận diện được ảnh.");
      setOutput(data.output);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Có lỗi khi nhận diện ảnh."); }
    finally { setBusy(false); }
  }

  return <section className="equation-ocr" aria-label="Nhận diện công thức từ ảnh">
    <div className="equation-ocr-head"><div><strong>Nhận diện công thức từ ảnh</strong><p>Chụp hoặc tải ảnh đề Toán; AI chuyển văn bản và công thức sang LaTeX để xem trước.</p></div><span className="equation-ocr-tag">Equation OCR</span></div>
    <input ref={inputRef} type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={disabled || busy} onChange={event => chooseFile(event.target.files?.[0])}/>
    <div className="equation-ocr-actions"><button type="button" className="solve-secondary" onClick={() => inputRef.current?.click()} disabled={disabled || busy}>Chọn ảnh</button><button type="button" className="button-primary" onClick={recognize} disabled={disabled || busy || !file}>{busy ? "Đang nhận diện…" : "Nhận diện công thức"}</button>{file && <span className="equation-ocr-filename">{file.name}</span>}</div>
    {preview && <img className="equation-ocr-image" src={preview} alt="Ảnh đề toán đã chọn"/>}
    {error && <p className="equation-ocr-error" role="alert">{error}</p>}
    {output && <div className="equation-ocr-result"><div className="equation-ocr-result-title">Kết quả nhận diện – cần đối chiếu ảnh gốc</div><div className="equation-ocr-preview"><MathText content={output}/></div><textarea className="equation-ocr-source" value={output} onChange={event => setOutput(event.target.value)} aria-label="Chỉnh sửa kết quả OCR" rows={7}/><button type="button" className="button-primary" onClick={() => onInsert(output)} disabled={disabled}>Chèn vào lời giải</button><p>OCR có thể nhầm ký hiệu. Hãy kiểm tra điều kiện, dấu và số mũ trước khi sử dụng.</p></div>}
  </section>;
}

import { useEffect, useRef, useState } from 'react';
import { subscribe } from './confirm.js';

export default function ConfirmModal() {
  const [request, setRequest] = useState(null);
  const dialog = useRef(null);
  useEffect(() => subscribe(setRequest), []);
  useEffect(() => {
    if (!request) return;
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, [request]);
  if (!request) return null;
  const prompt = request.mode === 'reference';
  const alert = request.mode === 'alert';
  return (
    <dialog ref={dialog} aria-labelledby="confirm-title" aria-describedby="confirm-body"
      onCancel={() => request.finish(null)}
      className="m-auto w-[min(92vw,26rem)] rounded-2xl bg-white p-6 text-slate-900 shadow-xl backdrop:bg-slate-950/60">
      <form onSubmit={(event) => {
        event.preventDefault();
        request.finish(prompt ? event.currentTarget.elements.reference.value.trim() : true);
      }}>
        <h2 id="confirm-title" className="text-lg font-semibold">{alert ? 'Thông báo' : prompt ? 'Xác nhận hoàn tiền' : 'Xác nhận thao tác'}</h2>
        <p id="confirm-body" className="my-4 whitespace-pre-line text-sm text-slate-600">{request.message}</p>
        {prompt && <label className="block text-sm font-medium">Mã chứng từ hoàn tiền
          <input name="reference" required minLength={3} maxLength={80} pattern=".*\S.+\S.*"
            title="Nhập mã chứng từ từ 3 đến 80 ký tự" autoFocus
            className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" />
        </label>}
        <div className="mt-6 flex justify-end gap-3 text-sm font-semibold">
          {!alert && <button type="button" onClick={() => request.finish(null)} className="rounded-lg border px-4 py-2">Hủy</button>}
          <button type="submit" className="rounded-lg bg-blue-700 px-4 py-2 text-white">{alert ? 'Đóng' : 'Xác nhận'}</button>
        </div>
      </form>
    </dialog>
  );
}

import { Barcode } from 'lucide-react';

export default function ExchangeSerialPicker({
  targetInventoryItem, exchangeSerialNumber, setExchangeSerialNumber
}) {
  return (
    targetInventoryItem?.hasSerial && (
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
            <Barcode className="h-3.5 w-3.5 text-indigo-400" />
            Mã Serial / IMEI máy mới:
          </label>
          {targetInventoryItem.serials?.filter((s) => s.status === 'IN_STOCK').length > 0 && (
            <span className="text-[11px] text-emerald-400">
              {targetInventoryItem.serials.filter((s) => s.status === 'IN_STOCK').length} máy sẵn sàng
            </span>
          )}
        </div>

        {targetInventoryItem.serials?.filter((s) => s.status === 'IN_STOCK').length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={exchangeSerialNumber}
              onChange={(e) => setExchangeSerialNumber(e.target.value)}
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-emerald-400 focus:border-indigo-500 focus:outline-none"
            >
              <option value="">-- Chọn mã Serial trong kho --</option>
              {targetInventoryItem.serials
                .filter((s) => s.status === 'IN_STOCK')
                .map((s) => (
                  <option key={s.serialNumber} value={s.serialNumber}>
                    {s.serialNumber}
                  </option>
                ))}
            </select>
            <input
              type="text"
              value={exchangeSerialNumber}
              onChange={(e) => setExchangeSerialNumber(e.target.value)}
              placeholder="Hoặc quét barcode / gõ mã Serial..."
              className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>
        ) : (
          <input
            type="text"
            value={exchangeSerialNumber}
            onChange={(e) => setExchangeSerialNumber(e.target.value)}
            placeholder="Quét mã vạch hoặc nhập mã Serial của máy mới..."
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        )}
      </div>
    )
  );
}

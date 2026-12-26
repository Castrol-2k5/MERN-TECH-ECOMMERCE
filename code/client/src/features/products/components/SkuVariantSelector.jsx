import { Check } from 'lucide-react';
import { formatVND } from '../../../utils/formatters.js';
import { variantForOption } from '../utils/variant.js';

export default function SkuVariantSelector({ options, selectedOptions, skus, onSelectSku }) {
  return (
    <div className="space-y-4 my-4">
      {options.map(({ name, values, displayType }) => {
        const color = displayType === 'color_picker' || /màu|color/i.test(name);
        return (
          <fieldset key={name}>
            <legend className="mb-2 text-sm font-bold text-slate-800">{name}</legend>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {values.map((value) => {
                const sku = variantForOption(skus, selectedOptions, name, value);
                const selected = selectedOptions[name] === value;
                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!sku}
                    aria-pressed={selected}
                    onClick={() => onSelectSku(sku)}
                    className={`relative flex items-center gap-2 rounded-xl border px-2 py-2 min-h-12 text-xs cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed focus-visible:outline-blue-600 ${color ? 'text-left' : 'justify-center'} ${selected ? 'border-blue-600 bg-blue-50/50 ring-1 ring-inset ring-blue-600' : 'border-slate-200 bg-white hover:border-blue-400'}`}
                  >
                    {color && sku?.images?.[0] && (
                      <img src={sku.images[0]} alt="" className="size-9 shrink-0 object-contain rounded" />
                    )}
                    <span className="min-w-0">
                      <span className="block font-semibold text-slate-900">{value}</span>
                      {!sku && <span className="block text-xs text-slate-500">Không có bản này</span>}
                      {color && sku && <span className="block text-xs text-slate-500 tabular-nums">{formatVND(sku.salePrice || sku.price)}</span>}
                    </span>
                    {selected && <Check aria-hidden className="absolute top-0 right-0 size-4 p-0.5 rounded-tr-lg rounded-bl-lg bg-blue-600 text-white" />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

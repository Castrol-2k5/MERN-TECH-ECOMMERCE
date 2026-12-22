import { useEffect, useState } from 'react';
import { BadgePercent, Clock3, Store, Ticket, TicketPercent } from 'lucide-react';
import { promotionService } from '../services/promotionService.js';

const currency = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const dateTime = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ActiveCampaigns() {
  const [campaigns, setCampaigns] = useState([]);

  useEffect(() => {
    const controller = new AbortController();
    promotionService.campaigns(controller.signal).then((result) => {
      if (!controller.signal.aborted) setCampaigns(result);
    }).catch(() => {
      // The checkout still calculates and validates eligible discounts independently.
    });
    return () => controller.abort();
  }, []);

  if (!campaigns.length) return null;
  return (
    <section className="my-10" aria-labelledby="online-campaign-title">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <h2 id="online-campaign-title" className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          <TicketPercent className="-rotate-12 text-blue-600" size={28} aria-hidden="true" />
          Ưu đãi online
        </h2>
        <p className="text-sm text-slate-600">Tự động áp dụng khi thanh toán</p>
      </div>
      <ul className="grid gap-5 lg:grid-cols-2">
        {campaigns.map(campaign => (
          <CampaignTicket key={campaign._id} campaign={campaign} />
        ))}
      </ul>
    </section>
  );
}

function CampaignTicket({ campaign }) {
  const percent = campaign.discountType === 'PERCENT';
  const Icon = percent ? BadgePercent : Ticket;
  const color = percent ? 'from-blue-600 to-blue-800' : 'from-violet-600 to-indigo-800';

  return (
    <li className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 sm:flex-row">
      <div className={`relative isolate flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 overflow-hidden bg-linear-to-br ${color} px-5 py-4 text-white sm:w-40 sm:flex-col sm:justify-center sm:px-3 sm:py-6 sm:text-center`}>
        <Icon aria-hidden="true" strokeWidth={1.2} className="absolute -right-5 -bottom-8 -z-10 size-32 -rotate-12 text-white/10" />
        <span className="text-sm font-semibold">Giảm</span>
        <strong className="text-2xl leading-tight font-extrabold tracking-tight wrap-anywhere">
          {percent ? <span className="text-4xl">{campaign.discountValue}%</span> : currency.format(campaign.discountValue)}
        </strong>
        {percent && campaign.maxDiscountAmount > 0 && (
          <span className="text-xs font-medium text-blue-50">Tối đa {currency.format(campaign.maxDiscountAmount)}</span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5">
        <h3 className="font-bold leading-snug text-slate-900 wrap-anywhere">{campaign.name}</h3>
        <div className="mt-2 mb-4 space-y-1 text-sm text-slate-600">
          {campaign.minOrderAmount > 0 && <p>Đơn từ <strong className="font-semibold text-slate-800">{currency.format(campaign.minOrderAmount)}</strong></p>}
          {campaign.itemRestricted && <p>Áp dụng cho sản phẩm đủ điều kiện</p>}
          {campaign.branchNames.length > 0 && (
            <p className="flex items-start gap-1.5">
              <Store size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
              Áp dụng tại {campaign.branchNames.join(', ')}
            </p>
          )}
        </div>
        <div className="mt-auto flex items-center gap-1.5 border-t border-dashed border-slate-200 pt-3 text-xs font-medium text-slate-600">
          <Clock3 size={15} aria-hidden="true" />
          <time dateTime={campaign.endsAt}>Đến {dateTime.format(new Date(campaign.endsAt))}</time>
        </div>
      </div>
    </li>
  );
}

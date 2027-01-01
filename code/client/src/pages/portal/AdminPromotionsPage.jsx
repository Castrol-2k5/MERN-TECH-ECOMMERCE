import { useEffect, useState } from 'react';
import { Plus, RefreshCw, Clock, Edit3, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
import {
  Badge,
  Button,
  DataTable,
  FilterBar,
  PageHeader,
  Select,
  StatusBadge
} from '../../components/common/index.js';
import { confirmAction } from '../../components/common/confirm.js';
import { vnd as money } from '../../utils/formatters.js';
import PromotionEditor from '../../features/promotions/components/PromotionEditor.jsx';
import { promotionService } from '../../features/promotions/services/promotionService.js';

const dateTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  dateStyle: 'short',
  timeStyle: 'short'
});

const usageMeta = {
  RESERVED: { label: 'Đang giữ lượt', tone: 'warning' },
  COMMITTED: { label: 'Đã sử dụng', tone: 'success' },
  RELEASED: { label: 'Đã nhả lượt', tone: 'neutral' }
};

function getPromotionStatusKey(promotion) {
  if (promotion.status === 'DRAFT') return 'DRAFT';
  if (promotion.status === 'PAUSED') return 'PAUSED';
  if (Date.now() < new Date(promotion.startsAt).getTime()) return 'SCHEDULED';
  if (Date.now() >= new Date(promotion.endsAt).getTime()) return 'ENDED';
  if (promotion.maxUses !== null && promotion.usedCount >= promotion.maxUses) return 'EXHAUSTED';
  return 'ACTIVE';
}

function PromotionUsage({ promotion, onClose }) {
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const current = result?.page === page ? result : null;

  useEffect(() => {
    let active = true;
    promotionService
      .usage(promotion._id, page)
      .then((data) => {
        if (active) setResult({ page, data });
      })
      .catch((error) => {
        if (active) setResult({ page, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [promotion._id, page]);

  const data = current?.data;

  const usageColumns = [
    {
      key: 'orderCode',
      header: 'Đơn hàng',
      render: (item) => (
        <span className="font-mono font-bold text-blue-300">{item.orderId?.orderCode || '—'}</span>
      )
    },
    {
      key: 'branch',
      header: 'Chi nhánh',
      truncate: true,
      maxWidth: 'max-w-[200px]',
      title: (item) => item.branchId?.name || '',
      render: (item) => item.branchId?.name || '—'
    },
    {
      key: 'amount',
      header: 'Mức giảm',
      numeric: true,
      render: (item) => <span className="font-mono text-emerald-300">{money.format(item.amount)}</span>
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (item) => {
        const meta = usageMeta[item.status] || { label: item.status, tone: 'neutral' };
        return (
          <Badge variant={meta.tone} theme="dark" size="sm" dot>
            {meta.label}
          </Badge>
        );
      }
    },
    {
      key: 'updatedAt',
      header: 'Ghi nhận',
      render: (item) => (
        <span className="font-mono text-slate-400">{dateTime.format(new Date(item.updatedAt))}</span>
      )
    }
  ];

  return (
    <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/95 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-white">Lịch sử sử dụng · {promotion.name}</h2>
          <p className="text-xs text-slate-400 mt-0.5">Theo dõi các đơn hàng đã giữ lượt hoặc áp dụng ưu đãi này</p>
        </div>
        <Button theme="dark" variant="secondary" size="sm" onClick={onClose}>
          Đóng
        </Button>
      </div>

      {current?.error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
          {current.error}
        </div>
      )}

      {data && data.totals?.length > 0 && (
        <ul className="flex flex-wrap gap-2.5 text-xs">
          {data.totals.map((total) => {
            const meta = usageMeta[total._id] || { label: total._id, tone: 'neutral' };
            return (
              <li
                key={total._id}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2 font-semibold text-slate-200 tabular-nums"
              >
                <Badge variant={meta.tone} theme="dark" size="sm" dot>
                  {meta.label}
                </Badge>
                <span>{total.count} lượt</span>
                <span className="text-slate-500">·</span>
                <span className="font-mono text-white">{money.format(total.amount)}</span>
              </li>
            );
          })}
        </ul>
      )}

      <DataTable
        theme="dark"
        ariaLabel="Lịch sử sử dụng khuyến mãi"
        columns={usageColumns}
        data={data?.redemptions || []}
        loading={!current}
        emptyTitle="Chưa có lượt sử dụng"
        emptyDescription="Ưu đãi này chưa ghi nhận giao dịch giữ lượt hoặc áp dụng nào."
        pagination={
          data && data.total > 0
            ? {
                currentPage: page,
                totalItems: data.total,
                pageSize: data.limit,
                onPageChange: setPage,
                itemName: 'lượt'
              }
            : null
        }
      />
    </section>
  );
}

export default function AdminPromotionsPage() {
  const [trigger, setTrigger] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [editor, setEditor] = useState(null);
  const [usage, setUsage] = useState(null);
  const [notice, setNotice] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const requestKey = `${trigger}:${page}:${refresh}`;

  const handleDeleteDraft = async (promotion) => {
    if (!(await confirmAction(`Xóa bản nháp ưu đãi "${promotion.name}"?`))) return;
    setDeleteError('');
    try {
      await promotionService.remove(promotion._id);
      setNotice(`Đã xóa bản nháp ${promotion.name}.`);
      setRefresh((value) => value + 1);
    } catch (err) {
      setDeleteError(err.message || 'Không xóa được bản nháp ưu đãi.');
    }
  };

  const current = result?.requestKey === requestKey ? result : null;

  useEffect(() => {
    let active = true;
    promotionService
      .list({ page, trigger: trigger || undefined })
      .then((data) => {
        if (active) setResult({ requestKey, data });
      })
      .catch((error) => {
        if (active) setResult({ requestKey, error: error.message });
      });
    return () => {
      active = false;
    };
  }, [page, trigger, requestKey]);

  const promotionColumns = [
    {
      key: 'name',
      header: 'Ưu đãi',
      truncate: true,
      maxWidth: 'max-w-[280px]',
      title: (p) => p.name,
      render: (promotion) => (
        <div className="min-w-0">
          <p className="font-semibold text-white truncate">{promotion.name}</p>
          <p className="mt-0.5 text-xs text-slate-400 truncate">
            {promotion.ownerCustomerId ? 'Phiếu đổi điểm' : promotion.code || 'Tự động'} ·{' '}
            {promotion.channels.join(' / ')}
          </p>
        </div>
      )
    },
    {
      key: 'discountValue',
      header: 'Mức giảm',
      numeric: true,
      render: (promotion) => (
        <span className="font-mono text-emerald-300">
          {promotion.discountType === 'PERCENT'
            ? `${promotion.discountValue}%`
            : money.format(promotion.discountValue)}
        </span>
      )
    },
    {
      key: 'period',
      header: 'Hiệu lực (VN)',
      render: (promotion) => (
        <span className="font-mono text-xs text-slate-300">
          {dateTime.format(new Date(promotion.startsAt))} – {dateTime.format(new Date(promotion.endsAt))}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (promotion) => (
        <StatusBadge domain="promotion" status={getPromotionStatusKey(promotion)} theme="dark" />
      )
    },
    {
      key: 'usage',
      header: 'Đã giữ / Dùng',
      numeric: true,
      render: (promotion) => (
        <span className="font-mono text-slate-200">
          {promotion.usedCount} / {promotion.maxUses ?? '∞'}
        </span>
      )
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (promotion) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          {!promotion.ownerCustomerId && (
            <Button
              theme="dark"
              variant="secondary"
              size="sm"
              icon={Edit3}
              onClick={() => {
                setUsage(null);
                setEditor({ promotion });
              }}
            >
              Sửa
            </Button>
          )}
          {!promotion.ownerCustomerId &&
            promotion.status === 'DRAFT' &&
            (promotion.usedCount || 0) === 0 && (
              <Button
                theme="dark"
                variant="danger"
                size="sm"
                icon={Trash2}
                onClick={() => handleDeleteDraft(promotion)}
              >
                Xóa nháp
              </Button>
            )}
          <Button
            theme="dark"
            variant="ghost"
            size="sm"
            icon={Clock}
            onClick={() => {
              setEditor(null);
              setUsage(promotion);
            }}
          >
            Lịch sử
          </Button>
        </div>
      )
    }
  ];

  return (
    <section className="space-y-5">
      <PageHeader
        theme="dark"
        title="Mã giảm giá và chương trình khuyến mãi"
        subtitle="Thiết lập voucher nhập mã, khuyến mãi tự động toàn chuỗi và theo dõi lượt sử dụng"
        actions={
          <Button
            theme="dark"
            variant="primary"
            size="md"
            icon={Plus}
            onClick={() => {
              setUsage(null);
              setEditor({});
            }}
          >
            Tạo ưu đãi
          </Button>
        }
      />

      {notice && (
        <div role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}
      {deleteError && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {editor && (
        <PromotionEditor
          key={editor.promotion?._id || 'new'}
          promotion={editor.promotion}
          onClose={() => setEditor(null)}
          onSaved={(saved) => {
            setNotice(`Đã lưu ${saved.name}.`);
            setEditor(null);
            setRefresh((value) => value + 1);
          }}
        />
      )}

      {usage && <PromotionUsage key={usage._id} promotion={usage} onClose={() => setUsage(null)} />}

      <FilterBar theme="dark">
        <div className="w-full sm:w-60">
          <Select
            theme="dark"
            aria-label="Cách áp dụng"
            value={trigger}
            onChange={(event) => {
              setTrigger(event.target.value);
              setPage(1);
            }}
            options={[
              { value: '', label: 'Cách áp dụng: Tất cả' },
              { value: 'CODE', label: 'Nhập mã (CODE)' },
              { value: 'AUTOMATIC', label: 'Tự động (AUTOMATIC)' }
            ]}
          />
        </div>
        <Button
          theme="dark"
          variant="secondary"
          size="md"
          icon={RefreshCw}
          onClick={() => setRefresh((value) => value + 1)}
        >
          Tải lại
        </Button>
      </FilterBar>

      {current?.error && (
        <div role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-300">
          {current.error}
        </div>
      )}

      <DataTable
        theme="dark"
        ariaLabel="Danh sách chương trình khuyến mãi"
        columns={promotionColumns}
        data={current?.data?.promotions || []}
        loading={!current}
        emptyTitle="Chưa có ưu đãi"
        emptyDescription="Tạo chương trình khuyến mãi hoặc mã giảm giá mới để bắt đầu."
        pagination={
          current?.data && current.data.total > 0
            ? {
                currentPage: page,
                totalItems: current.data.total,
                pageSize: current.data.limit,
                onPageChange: setPage,
                itemName: 'ưu đãi'
              }
            : null
        }
      />
    </section>
  );
}

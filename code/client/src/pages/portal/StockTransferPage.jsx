import TransferDetailsRow from '../../features/inventory/components/TransferDetailsRow.jsx';
import TransferStockSummary from '../../features/inventory/components/TransferStockSummary.jsx';
import ReceiveTransferItems from '../../features/inventory/components/ReceiveTransferItems.jsx';
import CancelTransferModal from '../../features/inventory/components/CancelTransferModal.jsx';
import ResolveTransferModal from '../../features/inventory/components/ResolveTransferModal.jsx';
import DispatchTransferModal from '../../features/inventory/components/DispatchTransferModal.jsx';
import { Fragment, useState, useEffect, useMemo, useCallback } from 'react';
import { useSelector } from 'react-redux';
import {
  ArrowLeftRight,
  Plus,
  Truck,
  CheckCircle2,
  Barcode,
  AlertCircle,
  Loader2,
  Layers,
  Trash2,
  Ban,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Search,
  Clock,
  Globe
} from 'lucide-react';
import axiosClient from '../../services/axiosClient.js';
import inventoryService from '../../features/inventory/services/inventoryService.js';
import { categoryService } from '../../features/categories/services/categoryService.js';
import usePosAudio from '../../features/pos/hooks/usePosAudio.js';
import {
  Badge,
  Button,
  DataTablePagination,
  EmptyState,
  KpiCard,
  Modal,
  PageHeader,
  StatusBadge
} from '../../components/common/index.js';

export const StockTransferPage = ({ embedded = false, externalBranchId = null }) => {
  const authUser = useSelector((state) => state.auth?.user);
  const { playSuccessBeep, playErrorBeep } = usePosAudio();
  const [activeTab, setActiveTab] = useState(authUser?.role === 'STAFF' ? 'inbound' : 'outbound');
  const [selectedBranchFilter, setSelectedBranchFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [transfers, setTransfers] = useState([]);
  const [branches, setBranches] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [sourceInventory, setSourceInventory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Create Transfer Modal State (Multi-SKU)
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [sourceBranchId, setSourceBranchId] = useState(authUser?.branchId || '');
  const [destinationBranchId, setDestinationBranchId] = useState('');
  const [selectedCategoryPath, setSelectedCategoryPath] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [selectedSkuId, setSelectedSkuId] = useState('');
  const [draftQty, setDraftQty] = useState(1);
  const [draftSerials, setDraftSerials] = useState([]);
  const [availableSerials, setAvailableSerials] = useState([]);
  const [draftItems, setDraftItems] = useState([]);
  const [carrierInfo, setCarrierInfo] = useState({
    carrierName: 'Vận chuyển nội bộ TechOne',
    driverName: '',
    driverPhone: ''
  });
  const [notes, setNotes] = useState('');
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState('');

  // Expandable Row State
  const [expandedTransferId, setExpandedTransferId] = useState(null);
  const [expandedSerialKeys, setExpandedSerialKeys] = useState({});

  // Receive Verification Modal State
  const [selectedTransferForReceive, setSelectedTransferForReceive] = useState(null);
  const [scannedSerials, setScannedSerials] = useState([]);
  const [receivedQuantities, setReceivedQuantities] = useState({});
  const [collapsedReceiveSkus, setCollapsedReceiveSkus] = useState({});
  const [receiveSearch, setReceiveSearch] = useState('');
  const [scanInput, setScanInput] = useState('');
  const [receiveLoading, setReceiveLoading] = useState(false);
  const [receiveError, setReceiveError] = useState('');
  const [discrepancyReport, setDiscrepancyReport] = useState('');
  const [isReportingDiscrepancy, setIsReportingDiscrepancy] = useState(false);

  // Cancel Transfer Modal State
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState('');

  // Resolve Discrepancy Modal State
  const [resolveTarget, setResolveTarget] = useState(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [resolveLoading, setResolveLoading] = useState(false);
  const [resolveError, setResolveError] = useState('');

  // Dispatch PENDING_PICK Modal State
  const [dispatchTarget, setDispatchTarget] = useState(null);
  const [dispatchSerialInputs, setDispatchSerialInputs] = useState({});
  const [dispatchAvailableSerials, setDispatchAvailableSerials] = useState({});
  const [dispatchLoading, setDispatchLoading] = useState(false);
  const [dispatchError, setDispatchError] = useState('');

  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const effectiveBranchFilter =
    authUser?.role === 'SUPER_ADMIN'
      ? embedded && externalBranchId
        ? externalBranchId
        : selectedBranchFilter
      : authUser?.branchId || 'ALL';
  const isChainWideView = authUser?.role === 'SUPER_ADMIN' && effectiveBranchFilter === 'ALL';

  const parseSerialText = (text) =>
    Array.from(
      new Set(
        String(text || '')
          .split(/[\r\n,;]+/)
          .map((s) => s.trim().toUpperCase())
          .filter(Boolean)
      )
    );

  const handleOpenDispatchModal = async (transferItem) => {
    setDispatchTarget(transferItem);
    setDispatchError('');
    const tItems = getTransferItems(transferItem);
    const initInputs = {};
    tItems.forEach((it) => {
      initInputs[String(it.productSkuId)] = '';
    });
    setDispatchSerialInputs(initInputs);
    setDispatchAvailableSerials({});

    const srcId = transferItem.sourceBranchId?._id || transferItem.sourceBranchId;
    if (!srcId) return;
    try {
      const entries = await Promise.all(
        tItems.map(async (it) => {
          const list = await inventoryService.getAllSerialNumbers({
            branchId: srcId,
            productSkuId: it.productSkuId,
            status: 'IN_STOCK'
          });
          return [String(it.productSkuId), list || []];
        })
      );
      setDispatchAvailableSerials(Object.fromEntries(entries));
    } catch {
      // User can still scan/paste serials manually
    }
  };

  const handleConfirmDispatch = async (e) => {
    e.preventDefault();
    if (!dispatchTarget) return;
    setDispatchError('');
    setDispatchLoading(true);
    try {
      const tItems = getTransferItems(dispatchTarget);
      const itemsPayload = tItems.map((it) => {
        const skuKey = String(it.productSkuId);
        const availList = dispatchAvailableSerials[skuKey] || [];
        const scanned = parseSerialText(dispatchSerialInputs[skuKey] || '');
        if (availList.length > 0 && scanned.length !== Number(it.quantity)) {
          throw new Error(
            `SKU ${it.sku} cần quét đúng ${it.quantity} mã Serial (hiện đã chọn ${scanned.length}).`
          );
        }
        return {
          productSkuId: skuKey,
          serialNumbers: scanned
        };
      });

      const updated = await inventoryService.dispatchTransfer(dispatchTarget._id, {
        items: itemsPayload
      });
      playSuccessBeep();
      setSuccessMsg(`Đã quét xuất kho phiếu ${updated?.transferCode || dispatchTarget.transferCode} thành công!`);
      setDispatchTarget(null);
      setRefreshTrigger((prev) => prev + 1);
    } catch (err) {
      playErrorBeep();
      setDispatchError(err.response?.data?.message || err.message || 'Lỗi khi quét xuất kho.');
    } finally {
      setDispatchLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;
    const fetchInitialData = async () => {
      try {
        setError('');
        const queryParams = new URLSearchParams({ type: isChainWideView ? 'all' : activeTab });
        if (authUser?.role === 'SUPER_ADMIN' && effectiveBranchFilter && effectiveBranchFilter !== 'ALL') {
          queryParams.append('branchId', effectiveBranchFilter);
        }

        const [transfersRes, branchesRes, categoriesList] = await Promise.all([
          axiosClient.get(`/inventory/transfers?${queryParams.toString()}`),
          axiosClient.get('/branches'),
          categoryService.getCategories().catch(() => [])
        ]);

        if (!ignore) {
          setTransfers(transfersRes.data?.transfers || []);
          const rawBranchList = (branchesRes.data?.branches || []).filter((b) => b.isActive !== false);
          const branchList = [...rawBranchList].sort((a, b) => {
            const aHq = Boolean(a.isHeadquarter || a.branchCode === 'BR-HQ');
            const bHq = Boolean(b.isHeadquarter || b.branchCode === 'BR-HQ');
            return Number(bHq) - Number(aHq);
          });
          setBranches(branchList);
          setAllCategories(Array.isArray(categoriesList) ? categoriesList : []);

          if (branchList.length > 0) {
            const hqBranch = branchList.find((b) => b.isHeadquarter || b.branchCode === 'BR-HQ');
            const preferredSource =
              !isChainWideView &&
              effectiveBranchFilter !== 'ALL' &&
              branchList.some((b) => String(b._id) === String(effectiveBranchFilter))
                ? effectiveBranchFilter
                : null;
            setSourceBranchId((prevSource) => {
              const resolvedSource =
                preferredSource ||
                (prevSource && branchList.some((b) => String(b._id) === String(prevSource))
                  ? prevSource
                  : authUser?.branchId || hqBranch?._id || branchList[0]._id);

              setDestinationBranchId((prevDest) => {
                if (
                  prevDest &&
                  String(prevDest) !== String(resolvedSource) &&
                  branchList.some((b) => String(b._id) === String(prevDest))
                ) {
                  return prevDest;
                }
                const firstDest =
                  branchList.find((b) => String(b._id) !== String(resolvedSource) && !b.isHeadquarter)?._id ||
                  branchList.find((b) => String(b._id) !== String(resolvedSource))?._id ||
                  '';
                return firstDest;
              });

              return resolvedSource;
            });
          }
        }
      } catch (err) {
        if (!ignore) {
          setError(err.response?.data?.message || err.message || 'Không thể tải dữ liệu điều chuyển kho.');
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    fetchInitialData();
    return () => {
      ignore = true;
    };
  }, [activeTab, effectiveBranchFilter, isChainWideView, refreshTrigger, authUser?.branchId, authUser?.role]);

  // Load real in-stock inventory of sourceBranchId when Create Modal opens or sourceBranchId changes
  useEffect(() => {
    if (!isCreateModalOpen || !sourceBranchId) return;
    let ignore = false;
    inventoryService
      .getBranchInventory(sourceBranchId)
      .then((list) => {
        if (!ignore) {
          setSourceInventory((Array.isArray(list) ? list : []).filter((it) => Number(it.quantityAvailable || 0) > 0));
        }
      })
      .catch(() => {
        if (!ignore) setSourceInventory([]);
      });
    return () => {
      ignore = true;
    };
  }, [isCreateModalOpen, sourceBranchId]);

  const fetchAvailableSerials = useCallback(async (branchId, skuId) => {
    if (!branchId || !skuId) {
      setAvailableSerials([]);
      return;
    }
    try {
      const res = await axiosClient.get(`/serials?branchId=${branchId}&status=IN_STOCK&productSkuId=${skuId}`);
      const list = Array.isArray(res?.data) ? res.data : res?.data?.serials || [];
      setAvailableSerials(list);
    } catch {
      setAvailableSerials([]);
    }
  }, []);

  // N-level recursive category tree filtered to items actually in stock at sourceBranchId
  const { childrenByParent, categoryLevels } = useMemo(() => {
    const map = new Map();
    const byId = new Map();
    for (const cat of allCategories) {
      if (!cat?._id) continue;
      byId.set(String(cat._id), cat);
      const pKey = cat.parentId ? String(cat.parentId) : 'ROOT';
      if (!map.has(pKey)) map.set(pKey, []);
      map.get(pKey).push(cat);
    }

    const activeSet = new Set();
    for (const it of sourceInventory) {
      let curId = it?.categoryId ? String(it.categoryId) : null;
      while (curId && byId.has(curId) && !activeSet.has(curId)) {
        activeSet.add(curId);
        const pId = byId.get(curId)?.parentId;
        curId = pId ? String(pId) : null;
      }
    }

    const filteredMap = new Map();
    for (const [k, list] of map.entries()) {
      const visible = (activeSet.size > 0 ? list.filter((c) => activeSet.has(String(c._id))) : list)
        .slice()
        .sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'vi'));
      if (visible.length > 0) filteredMap.set(k, visible);
    }

    const levels = [];
    const roots = filteredMap.get('ROOT') || [];
    if (roots.length > 0) {
      levels.push({
        depth: 0,
        parentName: null,
        selectedId: selectedCategoryPath[0] || 'ALL',
        options: roots
      });
      for (let i = 0; i < selectedCategoryPath.length; i++) {
        const chosenId = selectedCategoryPath[i];
        const children = filteredMap.get(chosenId) || [];
        if (children.length === 0) break;
        levels.push({
          depth: i + 1,
          parentName: byId.get(chosenId)?.name || '',
          selectedId: selectedCategoryPath[i + 1] || 'ALL',
          options: children
        });
      }
    }
    return { childrenByParent: filteredMap, categoryLevels: levels };
  }, [allCategories, sourceInventory, selectedCategoryPath]);

  const activeCategoryDescendants = useMemo(() => {
    if (selectedCategoryPath.length === 0) return null;
    const targetId = selectedCategoryPath[selectedCategoryPath.length - 1];
    const ids = new Set([targetId]);
    const queue = [targetId];
    while (queue.length > 0) {
      const cur = queue.shift();
      for (const ch of childrenByParent.get(cur) || []) {
        const chId = String(ch._id);
        if (!ids.has(chId)) {
          ids.add(chId);
          queue.push(chId);
        }
      }
    }
    return ids;
  }, [selectedCategoryPath, childrenByParent]);

  const filteredProducts = useMemo(() => {
    const prodMap = new Map();
    for (const inv of sourceInventory) {
      if (activeCategoryDescendants && (!inv.categoryId || !activeCategoryDescendants.has(String(inv.categoryId)))) {
        continue;
      }
      const pId = String(inv.productId);
      if (!prodMap.has(pId)) {
        prodMap.set(pId, {
          productId: pId,
          productName: inv.productName,
          hasSerial: inv.hasSerial,
          skus: []
        });
      }
      prodMap.get(pId).skus.push(inv);
    }
    return Array.from(prodMap.values()).sort((a, b) => a.productName.localeCompare(b.productName, 'vi'));
  }, [sourceInventory, activeCategoryDescendants]);

  const selectedProductObj = useMemo(
    () => filteredProducts.find((p) => p.productId === selectedProductId) || null,
    [filteredProducts, selectedProductId]
  );

  const selectedSkuInv = useMemo(
    () => selectedProductObj?.skus?.find((s) => String(s.productSkuId) === String(selectedSkuId)) || null,
    [selectedProductObj, selectedSkuId]
  );

  const alreadyQueuedQty = useMemo(() => {
    if (!selectedSkuId) return 0;
    return draftItems
      .filter((it) => String(it.productSkuId) === String(selectedSkuId))
      .reduce((sum, it) => sum + Number(it.quantity || 0), 0);
  }, [draftItems, selectedSkuId]);

  const maxSelectableQty = Math.max(0, Number(selectedSkuInv?.quantityAvailable || 0) - alreadyQueuedQty);

  const usedSerialsInDraft = useMemo(
    () => new Set(draftItems.flatMap((it) => it.serialNumbers || [])),
    [draftItems]
  );

  const selectableSerials = useMemo(
    () => availableSerials.filter((s) => !usedSerialsInDraft.has(s.serialNumber)),
    [availableSerials, usedSerialsInDraft]
  );

  const handleSelectProduct = (prodId) => {
    setSelectedProductId(prodId);
    const prod = filteredProducts.find((p) => p.productId === prodId);
    const firstSkuId = prod?.skus?.[0]?.productSkuId ? String(prod.skus[0].productSkuId) : '';
    setSelectedSkuId(firstSkuId);
    setDraftQty(1);
    setDraftSerials([]);
    if (firstSkuId) {
      fetchAvailableSerials(sourceBranchId, firstSkuId);
    } else {
      setAvailableSerials([]);
    }
  };

  const handleSelectSku = (skuId) => {
    setSelectedSkuId(skuId);
    setDraftQty(1);
    setDraftSerials([]);
    fetchAvailableSerials(sourceBranchId, skuId);
  };

  const handleAddDraftItem = () => {
    setCreateError('');
    if (!selectedSkuInv) {
      setCreateError('Vui lòng chọn sản phẩm và biến thể SKU.');
      return null;
    }
    const qty = Number(draftQty || 0);
    if (qty <= 0 || qty > maxSelectableQty) {
      setCreateError(`Số lượng điều chuyển phải từ 1 đến ${maxSelectableQty} (tồn khả dụng còn lại tại kho xuất).`);
      return null;
    }
    if (selectedSkuInv.hasSerial && draftSerials.length !== qty) {
      setCreateError(`Sản phẩm quản lý Serial yêu cầu chọn đủ ${qty} mã Serial.`);
      return null;
    }

    const nextItem = {
      productId: String(selectedSkuInv.productId),
      productSkuId: String(selectedSkuInv.productSkuId),
      sku: selectedSkuInv.sku,
      productName: selectedSkuInv.productName,
      quantity: qty,
      hasSerial: selectedSkuInv.hasSerial,
      serialNumbers: [...draftSerials]
    };

    setDraftItems((prev) => [...prev, nextItem]);
    setDraftQty(1);
    setDraftSerials([]);
    return nextItem;
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setCreateError('');

    if (!sourceBranchId || !destinationBranchId) {
      setCreateError('Vui lòng chọn cả chi nhánh xuất và chi nhánh tiếp nhận.');
      return;
    }
    if (String(sourceBranchId) === String(destinationBranchId)) {
      setCreateError('Chi nhánh tiếp nhận phải khác chi nhánh xuất chuyển.');
      return;
    }

    let finalItems = [...draftItems];
    if (finalItems.length === 0) {
      const added = handleAddDraftItem();
      if (!added) return;
      finalItems = [added];
    }

    try {
      setCreateLoading(true);
      await axiosClient.post('/inventory/transfers', {
        sourceBranchId,
        destinationBranchId,
        items: finalItems.map((it) => ({
          productId: it.productId,
          productSkuId: it.productSkuId,
          quantity: it.quantity,
          serialNumbers: it.serialNumbers
        })),
        carrierInfo,
        notes
      });

      setSuccessMsg(`Tạo phiếu điều chuyển kho (${finalItems.length} mặt hàng) thành công!`);
      setIsCreateModalOpen(false);
      setDraftItems([]);
      setNotes('');
      setLoading(true);
      setRefreshTrigger((prev) => prev + 1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setCreateError(err.response?.data?.message || err.message || 'Không thể tạo phiếu điều chuyển kho.');
    } finally {
      setCreateLoading(false);
    }
  };

  // Receive Verification Flow
  const filteredTransfers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transfers.filter((t) => {
      if (statusFilter === 'DISCREPANCY') {
        if (!(t.hasDiscrepancy && !t.discrepancyResolved)) return false;
      } else if (statusFilter !== 'ALL' && t.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      const itemsList = Array.isArray(t.items) ? t.items : [];
      const matchItem = itemsList.some(
        (it) =>
          String(it.productName || '').toLowerCase().includes(q) ||
          String(it.sku || '').toLowerCase().includes(q)
      );
      return (
        String(t.transferCode || '').toLowerCase().includes(q) ||
        String(t.sourceBranchId?.name || '').toLowerCase().includes(q) ||
        String(t.destinationBranchId?.name || '').toLowerCase().includes(q) ||
        matchItem
      );
    });
  }, [transfers, statusFilter, searchQuery]);

  const paginatedTransfers = filteredTransfers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const getTransferItems = (transfer) => (Array.isArray(transfer?.items) ? transfer.items : []);

  const handleOpenReceiveModal = (transfer) => {
    const itemsList = getTransferItems(transfer);
    const initialQuantities = {};
    itemsList.forEach((it) => {
      if (!it.serialNumbers || it.serialNumbers.length === 0) {
        initialQuantities[String(it.productSkuId)] = Number(it.quantity || 0);
      }
    });
    setSelectedTransferForReceive(transfer);
    setScannedSerials([]);
    setReceivedQuantities(initialQuantities);
    setCollapsedReceiveSkus({});
    setReceiveSearch('');
    setScanInput('');
    setReceiveError('');
    setDiscrepancyReport('');
    setIsReportingDiscrepancy(false);
  };

  const handleAddScannedSerial = (serial) => {
    const clean = serial.trim().toUpperCase();
    if (!clean) return;
    if (!selectedTransferForReceive?.serialNumbers?.includes(clean)) {
      playErrorBeep();
      setReceiveError(`Mã Serial '${clean}' không thuộc danh mục phiếu điều chuyển này.`);
      return;
    }
    if (scannedSerials.includes(clean)) {
      playErrorBeep();
      setReceiveError(`Mã Serial '${clean}' đã được quét trước đó.`);
      return;
    }
    playSuccessBeep();
    setScannedSerials((prev) => [...prev, clean]);
    setScanInput('');
    setReceiveError('');
  };

  const handleConfirmReceive = async () => {
    if (!selectedTransferForReceive) return;
    setReceiveError('');

    const itemsList = getTransferItems(selectedTransferForReceive);
    const expectedSerialCount = selectedTransferForReceive.serialNumbers?.length || 0;
    const hasSerialShortage = expectedSerialCount > 0 && scannedSerials.length < expectedSerialCount;

    const nonSerialItems = itemsList.filter(
      (it) => !it.serialNumbers || it.serialNumbers.length === 0
    );
    const receivedItemsPayload = nonSerialItems.map((it) => ({
      productSkuId: String(it.productSkuId),
      receivedQuantity: Math.max(
        0,
        Math.min(Number(it.quantity || 0), Number(receivedQuantities[String(it.productSkuId)] ?? it.quantity))
      )
    }));
    const hasQtyShortage = nonSerialItems.some((it) => {
      const qty = receivedQuantities[String(it.productSkuId)] ?? it.quantity;
      return Number(qty) < Number(it.quantity || 0);
    });

    if (hasSerialShortage || hasQtyShortage) {
      if (!isReportingDiscrepancy) {
        setReceiveError(
          'Số lượng / Serial thực nhận đang ít hơn số xuất trên phiếu. Vui lòng kiểm đếm đủ hoặc tích "Lập biên bản nhận thiếu / hàng hỏng" để ghi nhận sai lệch.'
        );
        return;
      }
      if (!discrepancyReport.trim()) {
        setReceiveError('Vui lòng nhập nội dung biên bản nhận thiếu / hàng hỏng trước khi xác nhận.');
        return;
      }
    }

    try {
      setReceiveLoading(true);
      await axiosClient.patch(`/inventory/transfers/${selectedTransferForReceive._id}/receive`, {
        scannedSerials,
        receivedItems: receivedItemsPayload,
        discrepancyReport: isReportingDiscrepancy ? discrepancyReport.trim() : ''
      });

      setSuccessMsg(`Nhập kho thành công phiếu ${selectedTransferForReceive.transferCode}!`);
      setSelectedTransferForReceive(null);
      setLoading(true);
      setRefreshTrigger((prev) => prev + 1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setReceiveError(err.response?.data?.message || err.message || 'Tiếp nhận điều chuyển kho thất bại.');
    } finally {
      setReceiveLoading(false);
    }
  };

  const handleConfirmResolveDiscrepancy = async (e) => {
    e.preventDefault();
    if (!resolveTarget) return;
    if (resolutionNote.trim().length < 2) {
      setResolveError('Vui lòng nhập ghi chú xử lý sai lệch (tối thiểu 2 ký tự).');
      return;
    }
    setResolveLoading(true);
    setResolveError('');
    try {
      await axiosClient.patch(`/inventory/transfers/${resolveTarget._id}/resolve-discrepancy`, {
        resolutionNote: resolutionNote.trim()
      });
      setSuccessMsg(`Đã xác nhận xử lý sai lệch cho phiếu ${resolveTarget.transferCode}!`);
      setResolveTarget(null);
      setResolutionNote('');
      setLoading(true);
      setRefreshTrigger((prev) => prev + 1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setResolveError(err.response?.data?.message || err.message || 'Không thể xác nhận xử lý sai lệch.');
    } finally {
      setResolveLoading(false);
    }
  };

  const handleConfirmCancel = async (e) => {
    e.preventDefault();
    if (!cancelTarget) return;
    if (cancelReason.trim().length < 2) {
      setCancelError('Vui lòng nhập lý do hủy phiếu (tối thiểu 2 ký tự).');
      return;
    }
    setCancelLoading(true);
    setCancelError('');
    try {
      await axiosClient.patch(`/inventory/transfers/${cancelTarget._id}/cancel`, {
        reason: cancelReason.trim()
      });
      setSuccessMsg(`Đã hủy phiếu ${cancelTarget.transferCode} và hoàn trả tồn kho!`);
      setCancelTarget(null);
      setCancelReason('');
      setLoading(true);
      setRefreshTrigger((prev) => prev + 1);
      setTimeout(() => setSuccessMsg(''), 4000);
    } catch (err) {
      setCancelError(err.response?.data?.message || err.message || 'Không thể hủy phiếu điều chuyển.');
    } finally {
      setCancelLoading(false);
    }
  };

  // KPIs
  const totalCount = transfers.length;
  const pendingPickCount = transfers.filter((t) => t.status === 'PENDING_PICK').length;
  const inTransitCount = transfers.filter((t) => t.status === 'IN_TRANSIT').length;
  const completedCount = transfers.filter((t) => t.status === 'COMPLETED').length;
  const activeBranchName =
    branches.find((b) => String(b._id) === String(effectiveBranchFilter))?.name || '';

  return (
    <div className={embedded ? 'space-y-5' : 'space-y-6'}>
      {/* Top Header */}
      {!embedded ? (
        <PageHeader
          title="Điều Chuyển Tồn Kho Liên Chi Nhánh"
          subtitle="Quản lý luân chuyển hàng hóa giữa các chi nhánh, theo dõi trạng thái vận chuyển và xác nhận nhập kho."
          badge="Luân chuyển đa chi nhánh"
          badgeVariant="info"
          actions={
            authUser?.role !== 'STAFF' && (
              <Button
                type="button"
                variant="primary"
                theme="dark"
                size="sm"
                leftIcon={Plus}
                onClick={() => {
                  setIsCreateModalOpen(true);
                  setCreateError('');
                  setDraftItems([]);
                  setSelectedCategoryPath([]);
                  setSelectedProductId('');
                  setSelectedSkuId('');
                  setDraftQty(1);
                  setDraftSerials([]);
                  if (!isChainWideView && effectiveBranchFilter !== 'ALL') {
                    setSourceBranchId(effectiveBranchFilter);
                  }
                }}
              >
                Tạo phiếu điều chuyển
              </Button>
            )
          }
        />
      ) : (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <p className="text-xs text-slate-400">
            Quản trị luân chuyển nhiều mặt hàng giữa các chi nhánh, theo dõi TRANSIT và kiểm đếm nhập kho
          </p>
          {authUser?.role !== 'STAFF' && (
            <Button
              type="button"
              variant="primary"
              theme="dark"
              size="sm"
              leftIcon={Plus}
              onClick={() => {
                setIsCreateModalOpen(true);
                setCreateError('');
                setDraftItems([]);
                setSelectedCategoryPath([]);
                setSelectedProductId('');
                setSelectedSkuId('');
                setDraftQty(1);
                setDraftSerials([]);
                if (!isChainWideView && effectiveBranchFilter !== 'ALL') {
                  setSourceBranchId(effectiveBranchFilter);
                }
              }}
            >
              Tạo phiếu điều chuyển
            </Button>
          )}
        </div>
      )}

      {successMsg && (
        <div className="p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/50 text-emerald-300 text-xs flex items-center gap-3 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-2xl bg-red-950/60 border border-red-500/50 text-red-300 text-xs flex items-center gap-3">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          title="Tổng phiếu"
          value={totalCount}
          icon={Layers}
          tone="neutral"
        />
        <KpiCard
          title="Chờ soạn & quét xuất"
          value={pendingPickCount}
          icon={Clock}
          tone="info"
        />
        <KpiCard
          title="Đang vận chuyển"
          value={inTransitCount}
          icon={Truck}
          tone="warning"
        />
        <KpiCard
          title="Đã nhập kho"
          value={completedCount}
          icon={CheckCircle2}
          tone="success"
        />
      </div>

      {/* Tabs & Search / Status Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-2">
        <div className="flex items-center gap-2">
          {isChainWideView ? (
            <div className="px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 bg-slate-800 text-cyan-300 border border-cyan-500/30">
              <Globe className="w-3.5 h-3.5" />
              <span>Toàn chuỗi (Tất cả phiếu điều chuyển)</span>
            </div>
          ) : (
            <>
              <button
                onClick={() => {
                  setActiveTab('outbound');
                  setCurrentPage(1);
                  setExpandedTransferId(null);
                }}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'outbound'
                    ? 'bg-slate-800 text-white border-b-2 border-blue-500'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Truck className="w-3.5 h-3.5" />
                <span>
                  {activeBranchName ? `Chuyển đi từ ${activeBranchName}` : 'Yêu cầu chuyển đi (Outbound)'}
                </span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('inbound');
                  setCurrentPage(1);
                  setExpandedTransferId(null);
                }}
                className={`px-4 py-2.5 rounded-t-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer ${
                  activeTab === 'inbound'
                    ? 'bg-slate-800 text-white border-b-2 border-blue-500'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  {activeBranchName ? `Chuyển đến ${activeBranchName}` : 'Tiếp nhận chuyển đến (Inbound)'}
                </span>
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
                setExpandedTransferId(null);
              }}
              placeholder="Tìm mã phiếu, SKU, tên sản phẩm..."
              className="bg-slate-900 border border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 w-52"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setCurrentPage(1);
              setExpandedTransferId(null);
            }}
            className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold cursor-pointer"
          >
            <option value="ALL">Mọi trạng thái</option>
            <option value="PENDING_PICK">Chờ soạn &amp; quét xuất</option>
            <option value="IN_TRANSIT">Đang trên đường</option>
            <option value="COMPLETED">Đã nhập kho</option>
            <option value="CANCELLED">Đã hủy</option>
            <option value="DISCREPANCY">Có sai lệch chưa xử lý</option>
          </select>

          {!embedded && authUser?.role === 'SUPER_ADMIN' && branches.length > 0 && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-400">Chi nhánh:</span>
              <select
                value={selectedBranchFilter}
                onChange={(e) => {
                  setSelectedBranchFilter(e.target.value);
                  setCurrentPage(1);
                  setExpandedTransferId(null);
                }}
                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-slate-200 font-semibold cursor-pointer"
              >
                <option value="ALL">Tất cả chi nhánh</option>
                {branches.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Transfers List Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
            <span>Đang tải danh sách điều chuyển...</span>
          </div>
        ) : filteredTransfers.length === 0 ? (
          <div className="p-4">
            <EmptyState
              icon={ArrowLeftRight}
              title="Không có phiếu điều chuyển"
              description="Chưa có phiếu điều chuyển nào phù hợp với tab và bộ lọc hiện tại."
              theme="dark"
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full border-separate border-spacing-0 text-left text-xs text-slate-300">
                <thead className="sticky top-0 z-10 bg-slate-950/95 backdrop-blur-sm text-slate-400 uppercase tracking-wider text-xs font-bold">
                  <tr>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Mã phiếu</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Chi nhánh xuất</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Chi nhánh nhận</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Sản phẩm &amp; SKU</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 text-center whitespace-nowrap">Số lượng</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Trạng thái</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 whitespace-nowrap">Ngày tạo</th>
                    <th className="border-b border-slate-800 py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {paginatedTransfers.map((item) => {
                    const transferItems = getTransferItems(item);
                    const multiCount = transferItems.length;
                    const isExpanded = expandedTransferId === item._id;
                    const canDispatchPending =
                      item.status === 'PENDING_PICK' &&
                      (authUser?.role === 'SUPER_ADMIN' ||
                        (authUser?.role === 'BRANCH_MANAGER' &&
                          String(authUser?.branchId) === String(item.sourceBranchId?._id || item.sourceBranchId)));
                    const canCancelOutbound =
                      (isChainWideView || activeTab === 'outbound') &&
                      (item.status === 'IN_TRANSIT' || item.status === 'PENDING_PICK') &&
                      (authUser?.role === 'SUPER_ADMIN' ||
                        (authUser?.role === 'BRANCH_MANAGER' &&
                          String(authUser?.branchId) === String(item.sourceBranchId?._id || item.sourceBranchId)));
                    const canReceiveInbound =
                      (isChainWideView || activeTab === 'inbound') &&
                      item.status === 'IN_TRANSIT' &&
                      ((authUser?.branchId &&
                        String(authUser.branchId) ===
                          String(item.destinationBranchId?._id || item.destinationBranchId)) ||
                        (authUser?.role === 'SUPER_ADMIN' &&
                          Boolean(item.destinationBranchId?.isHeadquarter)));
                    const canResolveDiscrepancy =
                      item.status === 'COMPLETED' &&
                      item.hasDiscrepancy &&
                      !item.discrepancyResolved &&
                      (authUser?.role === 'SUPER_ADMIN' ||
                        (authUser?.role === 'BRANCH_MANAGER' &&
                          (String(authUser?.branchId) === String(item.sourceBranchId?._id || item.sourceBranchId) ||
                            String(authUser?.branchId) === String(item.destinationBranchId?._id || item.destinationBranchId))));

                    return (
                      <Fragment key={item._id}>
                        <tr
                          onClick={() => setExpandedTransferId(isExpanded ? null : item._id)}
                          className={`hover:bg-slate-800/40 transition-colors cursor-pointer ${
                            isExpanded ? 'bg-slate-800/35' : ''
                          }`}
                        >
                          <td className="py-3.5 px-4 font-mono font-bold text-blue-400 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              {isExpanded ? (
                                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                              ) : (
                                <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" />
                              )}
                              <span>{item.transferCode}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                            {item.sourceBranchId?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-slate-300 whitespace-nowrap">
                            {item.destinationBranchId?.name || '—'}
                          </td>
                          <td className="py-3.5 px-4">
                            {multiCount > 1 ? (
                              <div>
                                <p className="font-bold text-white whitespace-nowrap">{multiCount} dòng sản phẩm</p>
                                <p
                                  className="text-xs text-slate-400 font-mono truncate max-w-[240px]"
                                  title={transferItems.map((it) => `${it.sku} (x${it.quantity})`).join(', ')}
                                >
                                  {transferItems.map((it) => `${it.sku} (x${it.quantity})`).join(', ')}
                                </p>
                              </div>
                            ) : (
                              <div>
                                <p className="font-bold text-white truncate max-w-[220px]" title={item.productName}>
                                  {item.productName}
                                </p>
                                <p className="text-xs text-slate-400 font-mono whitespace-nowrap">{item.sku}</p>
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-white whitespace-nowrap tabular-nums">
                            {item.quantity} máy
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <div className="flex flex-col gap-1">
                              <StatusBadge domain="transfer" status={item.status} theme="dark" size="sm" />
                              {item.status === 'COMPLETED' && item.hasDiscrepancy && !item.discrepancyResolved && (
                                <Badge variant="danger" theme="dark" size="sm" dot={false}>
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  Có sai lệch (Chờ xử lý)
                                </Badge>
                              )}
                              {item.status === 'COMPLETED' && item.hasDiscrepancy && item.discrepancyResolved && (
                                <Badge variant="success" theme="dark" size="sm" dot={false}>
                                  <ShieldCheck className="w-3 h-3 shrink-0" />
                                  Đã xử lý sai lệch
                                </Badge>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-400 whitespace-nowrap tabular-nums">
                            {new Date(item.createdAt).toLocaleDateString('vi-VN')}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            {canDispatchPending || canCancelOutbound || canReceiveInbound ? (
                              <div className="flex items-center justify-end gap-1.5">
                                {canDispatchPending && (
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    theme="dark"
                                    size="sm"
                                    leftIcon={Barcode}
                                    onClick={() => handleOpenDispatchModal(item)}
                                    className="!bg-cyan-600 hover:!bg-cyan-500 !border-cyan-500 !text-white whitespace-nowrap"
                                  >
                                    Soạn &amp; Quét xuất
                                  </Button>
                                )}
                                {canReceiveInbound && (
                                  <Button
                                    type="button"
                                    variant="primary"
                                    theme="dark"
                                    size="sm"
                                    onClick={() => handleOpenReceiveModal(item)}
                                    className="whitespace-nowrap"
                                  >
                                    Xác nhận nhập kho
                                  </Button>
                                )}
                                {canCancelOutbound && (
                                  <Button
                                    type="button"
                                    variant="danger"
                                    theme="dark"
                                    size="sm"
                                    leftIcon={Ban}
                                    onClick={() => {
                                      setCancelTarget(item);
                                      setCancelReason('');
                                      setCancelError('');
                                    }}
                                    className="whitespace-nowrap"
                                  >
                                    Hủy phiếu
                                  </Button>
                                )}
                              </div>
                            ) : (isChainWideView || activeTab === 'inbound') && item.status === 'IN_TRANSIT' ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-amber-300 font-semibold whitespace-nowrap">
                                Chờ chi nhánh đích nhận hàng
                              </span>
                            ) : canResolveDiscrepancy ? (
                              <Button
                                type="button"
                                variant="secondary"
                                theme="dark"
                                size="sm"
                                leftIcon={ShieldCheck}
                                onClick={() => {
                                  setResolveTarget(item);
                                  setResolutionNote('');
                                  setResolveError('');
                                }}
                                className="text-amber-300 border-amber-500/40 whitespace-nowrap"
                              >
                                Xử lý sai lệch
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-500 whitespace-nowrap">
                                {item.status === 'COMPLETED'
                                  ? 'Đã hoàn tất'
                                  : item.status === 'CANCELLED'
                                  ? 'Đã hủy'
                                  : 'Đang vận chuyển'}
                              </span>
                            )}
                          </td>
                        </tr>

                        <TransferDetailsRow
                          isExpanded={isExpanded}
                          item={item}
                          transferItems={transferItems}
                          expandedSerialKeys={expandedSerialKeys}
                          setExpandedSerialKeys={setExpandedSerialKeys}
                          canResolveDiscrepancy={canResolveDiscrepancy}
                          setResolveTarget={setResolveTarget}
                          setResolutionNote={setResolutionNote}
                          setResolveError={setResolveError}
                        />
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <DataTablePagination
              currentPage={currentPage}
              pageSize={pageSize}
              totalItems={filteredTransfers.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={(newSize) => {
                setPageSize(newSize);
                setCurrentPage(1);
              }}
              variant="dark"
              itemName="phiếu chuyển kho"
            />
          </>
        )}
      </div>

      {/* Modal 1: Create Transfer (Multi-SKU + N-level Category -> Product -> SKU) */}
      <Modal
        isOpen={isCreateModalOpen}
        onClose={() => !createLoading && setIsCreateModalOpen(false)}
        title="Tạo phiếu điều chuyển tồn kho (Multi-SKU)"
        subtitle="Chọn chi nhánh nguồn/đích và thêm danh sách sản phẩm cần luân chuyển."
        size="lg"
        theme="dark"
      >
        <div className="text-xs space-y-4">
          {createError && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs">
              {createError}
            </div>
          )}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            {/* Branch Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Chi nhánh xuất</label>
                <select
                  value={sourceBranchId}
                  disabled={authUser?.role === 'BRANCH_MANAGER'}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSourceBranchId(val);
                    setDraftItems([]);
                    setSelectedProductId('');
                    setSelectedSkuId('');
                    setAvailableSerials([]);
                    if (String(val) === String(destinationBranchId)) {
                      const alt = branches.find((b) => String(b._id) !== String(val));
                      setDestinationBranchId(alt?._id || '');
                    }
                  }}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white disabled:opacity-75 disabled:cursor-not-allowed"
                  required
                >
                  {branches.map((b) => (
                    <option key={b._id} value={b._id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 font-bold mb-1">Chi nhánh nhận</label>
                <select
                  value={destinationBranchId}
                  onChange={(e) => setDestinationBranchId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                  required
                >
                  <option value="">-- Chọn chi nhánh nhận --</option>
                  {branches
                    .filter((b) => String(b._id) !== String(sourceBranchId))
                    .map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.name}
                      </option>
                    ))}
                </select>
              </div>
            </div>

            {/* Hierarchical Category -> Product -> SKU Selector */}
            <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-200">Chọn mặt hàng cần xuất chuyển</span>
                <span className="text-xs text-slate-400">
                  Chỉ hiện sản phẩm còn tồn tại kho xuất
                </span>
              </div>

              {/* N-level Category Tree */}
              {categoryLevels.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {categoryLevels.map((lvl) => (
                    <select
                      key={lvl.depth}
                      value={lvl.selectedId}
                      onChange={(e) => {
                        const val = e.target.value;
                        const nextPath =
                          val === 'ALL'
                            ? selectedCategoryPath.slice(0, lvl.depth)
                            : [...selectedCategoryPath.slice(0, lvl.depth), val];
                        setSelectedCategoryPath(nextPath);
                        setSelectedProductId('');
                        setSelectedSkuId('');
                        setAvailableSerials([]);
                      }}
                      className="p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-semibold"
                    >
                      <option value="ALL">
                        {lvl.depth === 0 ? 'Tất cả danh mục' : `Tất cả trong ${lvl.parentName}`}
                      </option>
                      {lvl.options.map((cat) => (
                        <option key={cat._id} value={cat._id}>
                          {lvl.depth > 0 ? `↳ ${cat.name}` : cat.name}
                        </option>
                      ))}
                    </select>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 font-bold mb-1">Sản phẩm</label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white"
                  >
                    <option value="">-- Chọn sản phẩm ({filteredProducts.length}) --</option>
                    {filteredProducts.map((p) => (
                      <option key={p.productId} value={p.productId}>
                        {p.productName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 font-bold mb-1">Biến thể SKU</label>
                  <select
                    value={selectedSkuId}
                    onChange={(e) => handleSelectSku(e.target.value)}
                    disabled={!selectedProductObj}
                    className="w-full p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-white disabled:opacity-50"
                  >
                    <option value="">-- Chọn biến thể SKU --</option>
                    {(selectedProductObj?.skus || []).map((s) => (
                      <option key={s.productSkuId} value={s.productSkuId}>
                        {s.sku} (Tồn: {s.quantityAvailable})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <TransferStockSummary
                selectedSkuInv={selectedSkuInv}
                maxSelectableQty={maxSelectableQty}
                draftQty={draftQty}
                setDraftQty={setDraftQty}
                setDraftSerials={setDraftSerials}
                handleAddDraftItem={handleAddDraftItem}
                draftSerials={draftSerials}
                selectableSerials={selectableSerials}
              />
            </div>

            {/* Multi-SKU Draft List */}
            {draftItems.length > 0 && (
              <div className="p-3.5 rounded-2xl bg-slate-950 border border-blue-500/30 space-y-2">
                <div className="flex items-center justify-between font-bold text-blue-300">
                  <span>Danh sách mặt hàng trong phiếu ({draftItems.length} dòng):</span>
                  <span className="font-mono tabular-nums">
                    Tổng: {draftItems.reduce((s, it) => s + it.quantity, 0)} máy
                  </span>
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto scrollbar-thin">
                  {draftItems.map((it, idx) => (
                    <div
                      key={`${it.productSkuId}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-800"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-white truncate">{it.productName}</p>
                        <p className="text-xs text-slate-400 font-mono">
                          {it.sku} • SL: {it.quantity}
                          {it.serialNumbers.length > 0 ? ` • Serial: ${it.serialNumbers.join(', ')}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDraftItems((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 cursor-pointer shrink-0"
                        title="Xóa khỏi phiếu"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Carrier Info & Notes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 font-bold mb-1">Đơn vị vận chuyển</label>
                <input
                  type="text"
                  value={carrierInfo.carrierName}
                  onChange={(e) => setCarrierInfo((p) => ({ ...p, carrierName: e.target.value }))}
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">Tài xế / Giao nhận</label>
                <input
                  type="text"
                  value={carrierInfo.driverName}
                  onChange={(e) => setCarrierInfo((p) => ({ ...p, driverName: e.target.value }))}
                  placeholder="Tên tài xế..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
              <div>
                <label className="block text-slate-400 font-bold mb-1">SĐT tài xế</label>
                <input
                  type="text"
                  value={carrierInfo.driverPhone}
                  onChange={(e) => setCarrierInfo((p) => ({ ...p, driverPhone: e.target.value }))}
                  placeholder="09xx..."
                  className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-400 font-bold mb-1">Ghi chú điều chuyển</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Lý do cân bằng tồn kho hoặc yêu cầu chi nhánh..."
                className="w-full p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="primary"
                theme="dark"
                size="sm"
                loading={createLoading}
                disabled={createLoading}
              >
                Xác nhận xuất chuyển
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {/* Modal 2: Inbound Receiving Verification Modal (Discrepancy Reporting belongs ONLY here!) */}
      <Modal
        isOpen={Boolean(selectedTransferForReceive)}
        onClose={() => !receiveLoading && setSelectedTransferForReceive(null)}
        title="Kiểm đếm & Xác nhận nhập kho"
        subtitle={
          selectedTransferForReceive
            ? `Phiếu ${selectedTransferForReceive.transferCode} • ${getTransferItems(selectedTransferForReceive).length} dòng sản phẩm`
            : ''
        }
        size="xl"
        theme="dark"
      >
        {selectedTransferForReceive && (
          <div className="text-xs space-y-4">
            {receiveError && (
              <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-300 text-xs">
                {receiveError}
              </div>
            )}

            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <p className="text-slate-400">
                Phiếu điều chuyển: <strong className="text-blue-400 font-mono">{selectedTransferForReceive.transferCode}</strong>
                <span className="ml-3 text-slate-400">
                  ({getTransferItems(selectedTransferForReceive).length} dòng sản phẩm)
                </span>
              </p>
              <div className="flex items-center gap-3 tabular-nums">
                <span className="text-xs text-slate-400">
                  Tổng xuất: <strong className="text-white">{selectedTransferForReceive.quantity} máy</strong>
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  theme="dark"
                  size="sm"
                  onClick={() => {
                    const allItems = getTransferItems(selectedTransferForReceive);
                    const allSerials = Array.from(
                      new Set(allItems.flatMap((it) => it.serialNumbers || []))
                    );
                    const fullQtys = {};
                    allItems.forEach((it) => {
                      if (!it.serialNumbers || it.serialNumbers.length === 0) {
                        fullQtys[String(it.productSkuId)] = Number(it.quantity || 0);
                      }
                    });
                    setScannedSerials(allSerials);
                    setReceivedQuantities(fullQtys);
                    setReceiveError('');
                  }}
                  className="!border-emerald-500/40 !bg-emerald-500/15 !text-emerald-300 hover:!bg-emerald-500/25"
                >
                  Nhận đủ tất cả
                </Button>
              </div>
            </div>

            {/* Global Quick Barcode Scan Bar + Search Filter */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {selectedTransferForReceive.serialNumbers?.length > 0 && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-bold text-xs">
                    <span className="text-slate-300">Quét nhanh Serial:</span>
                    <span className="text-emerald-400 tabular-nums">
                      Đã quét: {scannedSerials.length} / {selectedTransferForReceive.serialNumbers.length}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={scanInput}
                      onChange={(e) => setScanInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddScannedSerial(scanInput);
                        }
                      }}
                      placeholder="Quét mã vạch hoặc gõ Serial..."
                      className="flex-1 p-2 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs focus:border-blue-500"
                    />
                    <Button
                      type="button"
                      variant="secondary"
                      theme="dark"
                      size="sm"
                      onClick={() => handleAddScannedSerial(scanInput)}
                    >
                      Quét
                    </Button>
                  </div>
                </div>
              )}

              <div className={`space-y-1 ${selectedTransferForReceive.serialNumbers?.length > 0 ? '' : 'md:col-span-2'}`}>
                <label className="block font-bold text-xs text-slate-300">
                  Tìm nhanh sản phẩm / SKU / Serial trong phiếu:
                </label>
                <input
                  type="text"
                  value={receiveSearch}
                  onChange={(e) => setReceiveSearch(e.target.value)}
                  placeholder="Gõ tên sản phẩm, SKU hoặc mã Serial..."
                  className="w-full p-2 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs focus:border-blue-500"
                />
              </div>
            </div>

            {/* Per-Item Verification Cards */}
            <div className="space-y-2.5 max-h-[40vh] overflow-y-auto scrollbar-thin pr-1">
              <ReceiveTransferItems
                getTransferItems={getTransferItems}
                selectedTransferForReceive={selectedTransferForReceive}
                receiveSearch={receiveSearch}
                collapsedReceiveSkus={collapsedReceiveSkus}
                scannedSerials={scannedSerials}
                receivedQuantities={receivedQuantities}
                setCollapsedReceiveSkus={setCollapsedReceiveSkus}
                setScannedSerials={setScannedSerials}
                setReceivedQuantities={setReceivedQuantities}
                handleAddScannedSerial={handleAddScannedSerial}
              />
            </div>

            {/* Discrepancy Reporting Block (Inbound Only) */}
            <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-amber-400">
                <input
                  type="checkbox"
                  checked={isReportingDiscrepancy}
                  onChange={(e) => setIsReportingDiscrepancy(e.target.checked)}
                  className="rounded text-amber-500 bg-slate-900 border-slate-700"
                />
                <span>Lập biên bản nhận thiếu / hàng hỏng (Sai lệch kiểm đếm)</span>
              </label>

              {isReportingDiscrepancy && (
                <textarea
                  rows="2"
                  value={discrepancyReport}
                  onChange={(e) => setDiscrepancyReport(e.target.value)}
                  placeholder="Ghi rõ số lượng máy thiếu, serial bị móp/vỡ khi vận chuyển..."
                  className="w-full p-2 bg-slate-900 border border-amber-500/40 rounded-xl text-white text-xs focus:outline-none"
                />
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
              <Button
                type="button"
                variant="secondary"
                theme="dark"
                size="sm"
                onClick={() => setSelectedTransferForReceive(null)}
              >
                Hủy bỏ
              </Button>
              <Button
                type="button"
                variant="success"
                theme="dark"
                size="sm"
                loading={receiveLoading}
                disabled={receiveLoading}
                leftIcon={CheckCircle2}
                onClick={handleConfirmReceive}
              >
                Xác nhận nhập kho chi nhánh
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 3: Cancel Transfer (Outbound IN_TRANSIT) */}
      <CancelTransferModal
        cancelTarget={cancelTarget}
        setCancelTarget={setCancelTarget}
        cancelError={cancelError}
        handleConfirmCancel={handleConfirmCancel}
        cancelReason={cancelReason}
        setCancelReason={setCancelReason}
        cancelLoading={cancelLoading}
      />

      {/* Modal 4: Resolve Discrepancy (Khép kín quy trình sai lệch) */}
      <ResolveTransferModal
        resolveTarget={resolveTarget}
        setResolveTarget={setResolveTarget}
        resolveError={resolveError}
        handleConfirmResolveDiscrepancy={handleConfirmResolveDiscrepancy}
        resolutionNote={resolutionNote}
        setResolutionNote={setResolutionNote}
        resolveLoading={resolveLoading}
      />
      {/* Modal 5: Dispatch PENDING_PICK (Quét mã Serial thực tế xuất kho) */}
      <DispatchTransferModal
        dispatchTarget={dispatchTarget}
        setDispatchTarget={setDispatchTarget}
        dispatchError={dispatchError}
        handleConfirmDispatch={handleConfirmDispatch}
        getTransferItems={getTransferItems}
        dispatchAvailableSerials={dispatchAvailableSerials}
        dispatchSerialInputs={dispatchSerialInputs}
        parseSerialText={parseSerialText}
        setDispatchSerialInputs={setDispatchSerialInputs}
        dispatchLoading={dispatchLoading}
      />
    </div>
  );
};

export default StockTransferPage;

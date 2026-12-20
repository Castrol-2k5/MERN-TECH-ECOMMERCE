import StocktakeSerialList from '../../features/inventory/components/StocktakeSerialList.jsx';
import StocktakeQuantities from '../../features/inventory/components/StocktakeQuantities.jsx';
import TransferRequestRows from '../../features/inventory/components/TransferRequestRows.jsx';
import RmaHistoryRows from '../../features/inventory/components/RmaHistoryRows.jsx';
import TransferApprovalModal from '../../features/inventory/components/TransferApprovalModal.jsx';
import TransferRejectionModal from '../../features/inventory/components/TransferRejectionModal.jsx';
import CompleteRmaModal from '../../features/inventory/components/CompleteRmaModal.jsx';
import MarkDefectiveModal from '../../features/inventory/components/MarkDefectiveModal.jsx';
import { useState, useEffect, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, Barcode, Plus, CheckCircle2, AlertTriangle, PackagePlus, Wrench, RefreshCw, Send, Search, Layers, X, Trash2 } from 'lucide-react';
import inventoryService from '../../features/inventory/services/inventoryService.js';
import { categoryService } from '../../features/categories/services/categoryService.js';
import axiosClient from '../../services/axiosClient.js';
import usePosAudio from '../../features/pos/hooks/usePosAudio.js';

export const BranchStocktakePage = ({ embedded = false, forcedTab = null, externalBranchId }) => {
  const authUser = useSelector((state) => state.auth?.user);
  const [searchParams] = useSearchParams();
  const isManagerOrAdmin = ['BRANCH_MANAGER', 'SUPER_ADMIN'].includes(authUser?.role);
  const isSuperAdmin = authUser?.role === 'SUPER_ADMIN';
  const myBranchId = isSuperAdmin && externalBranchId ? externalBranchId :
    typeof authUser?.branchId === 'object' ? authUser?.branchId?._id || '' : authUser?.branchId || '';

  const { playSuccessBeep, playErrorBeep } = usePosAudio();

  const initialTabParam = searchParams.get('tab');
  const [manualTab, setActiveTab] = useState(
    forcedTab || (['STOCKTAKE', 'REQUESTS', 'RMA'].includes(initialTabParam) ? initialTabParam : 'STOCKTAKE')
  ); // 'STOCKTAKE' | 'REQUESTS' | 'RMA'

  const activeTab = forcedTab || manualTab;
  const [refreshTick, setRefreshTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState('');
  const [toast, setToast] = useState(null);

  // Reference data
  const [branches, setBranches] = useState([]);
  const [products, setProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);

  // Tab 1: Stocktake state
  const [stocktakes, setStocktakes] = useState([]);
  const [selectedStocktake, setSelectedStocktake] = useState(null);
  const [scanInput, setScanInput] = useState('');
  const [completeNote, setCompleteNote] = useState('');
  const [newStocktakeNote, setNewStocktakeNote] = useState('');
  const [stocktakeSection, setStocktakeSection] = useState('SERIAL');
  const [serialFilterTab, setSerialFilterTab] = useState('MISSING');
  const [stocktakeSearch, setStocktakeSearch] = useState('');
  const [collapsedStocktakeSkus, setCollapsedStocktakeSkus] = useState({});
  const [draftQuantityCounts, setDraftQuantityCounts] = useState({});

  // Tab 2: Pull Transfer Request state
  const [transferRequests, setTransferRequests] = useState([]);
  const [reqSourceBranchId, setReqSourceBranchId] = useState(searchParams.get('sourceBranchId') || '');
  const [reqCategoryPath, setReqCategoryPath] = useState([]);
  const [reqProductId, setReqProductId] = useState(searchParams.get('productId') || '');
  const [reqSkuId, setReqSkuId] = useState(searchParams.get('skuId') || '');
  const [reqQty, setReqQty] = useState(1);
  const [reqDraftItems, setReqDraftItems] = useState([]);
  const [reqReason, setReqReason] = useState('');
  const [requestDirectionTab, setRequestDirectionTab] = useState(
    searchParams.get('productId') || searchParams.get('sourceBranchId') ? 'OUTGOING' : 'INCOMING'
  ); // 'INCOMING' | 'OUTGOING'
  const [approveTarget, setApproveTarget] = useState(null);
  const [approveNote, setApproveNote] = useState('Đã duyệt cấp hàng và xuất chuyển kho');
  const [approveAvailableSerials, setApproveAvailableSerials] = useState({});
  const [approveSelectedSerials, setApproveSelectedSerials] = useState({});
  const [approveLoadingSerials, setApproveLoadingSerials] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectNote, setRejectNote] = useState('Kho nguồn hiện chưa đủ tồn để cấp');


  // Tab 3: RMA Outbound state
  const [defectiveSerials, setDefectiveSerials] = useState([]);
  const [rmaHistory, setRmaHistory] = useState([]);
  const [selectedDefective, setSelectedDefective] = useState([]);
  const [rmaSearch, setRmaSearch] = useState('');
  const [expandedRmaId, setExpandedRmaId] = useState(null);
  const [completeRmaTarget, setCompleteRmaTarget] = useState(null);
  const [rmaResolutionType, setRmaResolutionType] = useState('RETURNED_TO_STOCK');
  const [rmaResolutionNote, setRmaResolutionNote] = useState('');
  const [isMarkDefectiveOpen, setIsMarkDefectiveOpen] = useState(false);
  const [inStockSerials, setInStockSerials] = useState([]);
  const [loadingInStockSerials, setLoadingInStockSerials] = useState(false);
  const [defectSerialInput, setDefectSerialInput] = useState('');
  const [defectType, setDefectType] = useState('Lỗi kỹ thuật / Không lên nguồn');
  const [defectReason, setDefectReason] = useState('');
  const [defectSearch, setDefectSearch] = useState('');
  const [rmaDestType, setRmaDestType] = useState('HQ_CENTER');
  const [rmaDestName, setRmaDestName] = useState('Kho Trung Tâm Bảo Hành HQ');
  const [rmaTracking, setRmaTracking] = useState('');
  const [rmaReason, setRmaReason] = useState('');

  const [busy, setBusy] = useState(false);

  const requestKey = `${myBranchId}:${activeTab}:${refreshTick}`;
  const isLoading = loadedKey !== requestKey;

  const notify = (type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosClient.get('/branches'),
      axiosClient.get('/products?limit=100'),
      categoryService.getCategories().catch(() => [])
    ])
      .then(([bRes, pRes, catList]) => {
        if (!active) return;
        const bList = bRes.data?.branches || [];
        setBranches(bList);
        const hq = bList.find((b) => b.isHeadquarter || b.branchCode === 'BR-HQ') || bList[0];
        if (hq) {
          setReqSourceBranchId((prev) => prev || hq._id);
        }

        const pList = pRes.data?.products || [];
        setProducts(pList);
        setAllCategories(Array.isArray(catList) ? catList : []);

        const paramProdId = searchParams.get('productId');
        const paramSkuId = searchParams.get('skuId');
        const targetProd = (paramProdId && pList.find((p) => p._id === paramProdId)) || pList[0];
        if (targetProd) {
          setReqProductId((prev) => prev || targetProd._id);
          const targetSku =
            (paramSkuId && targetProd.skus?.find((s) => s._id === paramSkuId)) || targetProd.skus?.[0];
          if (targetSku) {
            setReqSkuId((prev) => prev || targetSku._id);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      inventoryService.getStocktakes(myBranchId ? { branchId: myBranchId } : {}),
      inventoryService.getTransferRequests(myBranchId ? { branchId: myBranchId } : {}),
      inventoryService.getDefectiveSerials(myBranchId ? { branchId: myBranchId } : {}),
      inventoryService.getRmaOutbounds(myBranchId ? { branchId: myBranchId } : {})
    ])
      .then(([stkList, reqList, defList, rmaList]) => {
        if (!cancelled) {
          setStocktakes(stkList);
          setTransferRequests(reqList);
          setDefectiveSerials(defList);
          setRmaHistory(rmaList);
          setLoadedKey(requestKey);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setToast({
            type: 'error',
            message: err?.response?.data?.message || err?.message || 'Lỗi tải dữ liệu kiểm kho.'
          });
          setLoadedKey(requestKey);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [requestKey, myBranchId]);

  const reqCategoryLevels = useMemo(() => {
    const levels = [];
    const roots = allCategories.filter((c) => !c.parentId);
    if (roots.length > 0) levels.push(roots);
    for (const selId of reqCategoryPath) {
      const children = allCategories.filter(
        (c) => String(c.parentId?._id || c.parentId || '') === String(selId)
      );
      if (children.length > 0) levels.push(children);
      else break;
    }
    return levels;
  }, [allCategories, reqCategoryPath]);

  const activeReqCategoryId = reqCategoryPath[reqCategoryPath.length - 1] || '';

  const allowedReqCategoryIds = useMemo(() => {
    if (!activeReqCategoryId) return null;
    const result = new Set([String(activeReqCategoryId)]);
    const queue = [String(activeReqCategoryId)];
    while (queue.length > 0) {
      const cur = queue.shift();
      allCategories.forEach((c) => {
        const pid = String(c.parentId?._id || c.parentId || '');
        if (pid === cur && !result.has(String(c._id))) {
          result.add(String(c._id));
          queue.push(String(c._id));
        }
      });
    }
    return result;
  }, [allCategories, activeReqCategoryId]);

  const filteredReqProducts = useMemo(() => {
    if (!allowedReqCategoryIds) return products;
    return products.filter((p) => {
      const catId = String(p.categoryId?._id || p.categoryId || '');
      return allowedReqCategoryIds.has(catId);
    });
  }, [products, allowedReqCategoryIds]);

  const selectedProductObj = useMemo(
    () => products.find((p) => p._id === reqProductId) || null,
    [products, reqProductId]
  );

  const syncSelectedStocktake = (doc, resetTabs = false) => {
    setSelectedStocktake(doc);
    if (doc) {
      const nextCounts = {};
      (doc.quantityItems || []).forEach((it) => {
        nextCounts[String(it.productSkuId)] = Number(it.countedQuantity ?? 0);
      });
      setDraftQuantityCounts(nextCounts);
      if (resetTabs) {
        setStocktakeSection('SERIAL');
        setSerialFilterTab('MISSING');
        setStocktakeSearch('');
        setCollapsedStocktakeSkus({});
      }
    }
  };

  const expectedSerialLookup = useMemo(() => {
    const map = new Map();
    (selectedStocktake?.expectedSerials || []).forEach((item) => {
      map.set(String(item.serialNumber).toUpperCase(), item);
    });
    return map;
  }, [selectedStocktake]);

  const matchedSerials = useMemo(() => {
    if (!selectedStocktake) return [];
    const scanned = selectedStocktake.scannedSerials || [];
    return scanned.filter((sn) => expectedSerialLookup.has(String(sn).toUpperCase()));
  }, [selectedStocktake, expectedSerialLookup]);

  const buildGroupedSerials = (serialList = [], keyword = '') => {
    const kw = keyword.trim().toLowerCase();
    const groups = new Map();

    serialList.forEach((sn) => {
      const meta = expectedSerialLookup.get(String(sn).toUpperCase());
      const productName = meta?.productName || 'Sản phẩm không xác định';
      const sku = meta?.sku || 'N/A';
      const skuKey = String(meta?.productSkuId || sku || 'OTHER');

      if (
        kw &&
        !String(sn).toLowerCase().includes(kw) &&
        !productName.toLowerCase().includes(kw) &&
        !sku.toLowerCase().includes(kw)
      ) {
        return;
      }

      if (!groups.has(skuKey)) {
        groups.set(skuKey, { skuKey, productName, sku, serials: [] });
      }
      groups.get(skuKey).serials.push(sn);
    });

    return [...groups.values()];
  };

  // Handlers Tab 1
  const handleCreateStocktake = async () => {
    setBusy(true);
    try {
      const created = await inventoryService.createStocktake({ branchId: myBranchId || undefined, note: newStocktakeNote.trim() });
      if (created) {
        syncSelectedStocktake(created, true);
        setNewStocktakeNote('');
        notify('success', `Đã khởi tạo phiên kiểm kho ${created.stocktakeCode}`);
        setRefreshTick((t) => t + 1);
      }
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể tạo phiên kiểm kho.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenStocktake = async (id) => {
    try {
      const detail = await inventoryService.getStocktakeDetail(id);
      syncSelectedStocktake(detail, true);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể tải chi tiết kiểm kho.');
    }
  };

  const handleScanSubmit = async (e) => {
    e.preventDefault();
    if (!selectedStocktake || !scanInput.trim()) return;
    const serialNumbers = scanInput
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean);
    if (serialNumbers.length === 0) return;

    setBusy(true);
    try {
      const res = await inventoryService.scanStocktakeSerials(selectedStocktake._id, { serialNumbers });
      if (res?.stocktake) {
        syncSelectedStocktake(res.stocktake);
      }
      setScanInput('');
      playSuccessBeep();
      notify('success', `Đã ghi nhận ${res?.newlyAddedCount || 0} mã Serial mới.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      playErrorBeep();
      notify('error', err?.response?.data?.message || err?.message || 'Lỗi quét mã Serial.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleScanSerial = async (serialNumber, isCurrentlyScanned) => {
    if (!selectedStocktake || selectedStocktake.status !== 'IN_PROGRESS' || busy) return;
    setBusy(true);
    try {
      const payload = isCurrentlyScanned
        ? { removeSerials: [serialNumber] }
        : { serialNumbers: [serialNumber] };
      const res = await inventoryService.scanStocktakeSerials(selectedStocktake._id, payload);
      if (res?.stocktake) {
        syncSelectedStocktake(res.stocktake);
      }
      if (!isCurrentlyScanned) playSuccessBeep();
      setRefreshTick((t) => t + 1);
    } catch (err) {
      playErrorBeep();
      notify('error', err?.response?.data?.message || err?.message || 'Không thể cập nhật trạng thái Serial.');
    } finally {
      setBusy(false);
    }
  };

  const handleScanAllForSku = async (serialsList) => {
    if (!selectedStocktake || selectedStocktake.status !== 'IN_PROGRESS' || !serialsList?.length || busy) return;
    setBusy(true);
    try {
      const res = await inventoryService.scanStocktakeSerials(selectedStocktake._id, {
        serialNumbers: serialsList
      });
      if (res?.stocktake) {
        syncSelectedStocktake(res.stocktake);
      }
      playSuccessBeep();
      notify('success', `Đã xác nhận khớp ${res?.newlyAddedCount || 0} Serial cho SKU.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      playErrorBeep();
      notify('error', err?.response?.data?.message || err?.message || 'Không thể cập nhật hàng loạt.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveQuantityCounts = async (countsMap = draftQuantityCounts) => {
    if (!selectedStocktake || selectedStocktake.status !== 'IN_PROGRESS') return;
    const items = selectedStocktake.quantityItems || [];
    if (items.length === 0) return;

    const quantityCounts = items.map((it) => ({
      productSkuId: String(it.productSkuId),
      countedQuantity: Math.max(0, Number(countsMap[String(it.productSkuId)] ?? it.countedQuantity ?? 0))
    }));

    setBusy(true);
    try {
      const res = await inventoryService.scanStocktakeSerials(selectedStocktake._id, { quantityCounts });
      if (res?.stocktake) {
        syncSelectedStocktake(res.stocktake);
      }
      notify('success', 'Đã lưu số liệu kiểm đếm hàng số lượng.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể lưu kiểm đếm số lượng.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompleteStocktake = async () => {
    if (!selectedStocktake) return;
    setBusy(true);
    try {
      const quantityItems = selectedStocktake.quantityItems || [];
      const quantityCounts = quantityItems.map((it) => ({
        productSkuId: String(it.productSkuId),
        countedQuantity: Math.max(
          0,
          Number(draftQuantityCounts[String(it.productSkuId)] ?? it.countedQuantity ?? 0)
        )
      }));
      const done = await inventoryService.completeStocktake(selectedStocktake._id, {
        note: completeNote.trim(),
        ...(quantityCounts.length > 0 ? { quantityCounts } : {})
      });
      syncSelectedStocktake(done);
      setCompleteNote('');
      notify('success', `Đã chốt biên bản kiểm kho ${done?.stocktakeCode}!`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể chốt biên bản.');
    } finally {
      setBusy(false);
    }
  };

  // Handlers Tab 2
  const handleAddReqDraftItem = () => {
    if (!reqProductId || !reqSkuId) return;
    const prod = products.find((p) => p._id === reqProductId);
    const skuObj = prod?.skus?.find((s) => s._id === reqSkuId);
    if (!prod || !skuObj) return;
    const qty = Math.max(1, Number(reqQty) || 1);

    setReqDraftItems((prev) => {
      const idx = prev.findIndex((it) => String(it.productSkuId) === String(reqSkuId));
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + qty };
        return next;
      }
      return [
        ...prev,
        {
          productId: prod._id,
          productSkuId: skuObj._id,
          sku: skuObj.sku,
          productName: prod.name,
          quantity: qty
        }
      ];
    });
    setReqQty(1);
  };

  const handleRemoveReqDraftItem = (skuId) => {
    setReqDraftItems((prev) => prev.filter((it) => String(it.productSkuId) !== String(skuId)));
  };

  const handleCreateTransferRequest = async (e) => {
    e.preventDefault();
    if (!reqSourceBranchId) return;

    const itemsToSubmit =
      reqDraftItems.length > 0
        ? reqDraftItems.map((it) => ({
            productId: it.productId,
            productSkuId: it.productSkuId,
            quantity: Number(it.quantity) || 1
          }))
        : reqProductId && reqSkuId
        ? [{ productId: reqProductId, productSkuId: reqSkuId, quantity: Math.max(1, Number(reqQty) || 1) }]
        : [];

    if (itemsToSubmit.length === 0) {
      notify('error', 'Vui lòng chọn hoặc thêm ít nhất 1 sản phẩm vào yêu cầu xin cấp hàng.');
      return;
    }

    setBusy(true);
    try {
      const created = await inventoryService.createTransferRequest({
        requestingBranchId: myBranchId || undefined,
        sourceBranchId: reqSourceBranchId,
        items: itemsToSubmit,
        reason: reqReason.trim()
      });
      setReqReason('');
      setReqDraftItems([]);
      setRequestDirectionTab('OUTGOING');
      notify('success', `Đã gửi yêu cầu xin cấp hàng ${created?.requestCode}!`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể gửi yêu cầu cấp hàng.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenApproveModal = async (rq) => {
    setApproveTarget(rq);
    setApproveNote('Đã duyệt cấp hàng và xuất chuyển kho');
    setApproveAvailableSerials({});
    setApproveSelectedSerials({});
    setApproveLoadingSerials(true);

    try {
      const srcBranchId = rq.sourceBranchId?._id || rq.sourceBranchId;
      const serialResults = {};
      const initialSelected = {};

      await Promise.all(
        (rq.items || []).map(async (it) => {
          const skuId = String(it.productSkuId);
          const prodFromList = products.find((p) => String(p._id) === String(it.productId?._id || it.productId));
          const isSerialManaged =
            typeof it.productId?.isSerialManaged === 'boolean'
              ? it.productId.isSerialManaged
              : Boolean(prodFromList?.isSerialManaged);

          if (isSerialManaged && srcBranchId) {
            const list = await inventoryService.getSerials({
              branchId: srcBranchId,
              status: 'IN_STOCK',
              productSkuId: skuId
            });
            serialResults[skuId] = list;
            initialSelected[skuId] = list.slice(0, Number(it.quantity || 0)).map((s) => s.serialNumber);
          }
        })
      );

      setApproveAvailableSerials(serialResults);
      setApproveSelectedSerials(initialSelected);
    } catch {
      notify('error', 'Không thể tải danh sách Serial tại kho nguồn.');
    } finally {
      setApproveLoadingSerials(false);
    }
  };

  const handleConfirmApprove = async (e) => {
    e.preventDefault();
    if (!approveTarget) return;

    for (const it of approveTarget.items || []) {
      const skuId = String(it.productSkuId);
      const prodFromList = products.find((p) => String(p._id) === String(it.productId?._id || it.productId));
      const isSerialManaged =
        typeof it.productId?.isSerialManaged === 'boolean'
          ? it.productId.isSerialManaged
          : Boolean(prodFromList?.isSerialManaged);
      if (isSerialManaged) {
        const picked = approveSelectedSerials[skuId] || [];
        if (picked.length !== Number(it.quantity || 0)) {
          notify(
            'error',
            `Sản phẩm ${it.sku} yêu cầu chọn đủ ${it.quantity} Serial (hiện mới chọn ${picked.length}).`
          );
          return;
        }
      }
    }

    setBusy(true);
    try {
      const res = await inventoryService.approveTransferRequest(approveTarget._id, {
        reviewNote: approveNote.trim() || 'Đã duyệt cấp hàng bổ sung',
        dispatchTransfer: true,
        serialsMap: approveSelectedSerials
      });
      const trfCode = res?.transfer?.transferCode;
      notify(
        'success',
        trfCode
          ? `Đã duyệt yêu cầu & tự động xuất phiếu chuyển kho ${trfCode}!`
          : 'Đã duyệt yêu cầu xin cấp hàng!'
      );
      setApproveTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể duyệt & xuất chuyển kho.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setBusy(true);
    try {
      await inventoryService.rejectTransferRequest(rejectTarget._id, {
        reviewNote: rejectNote.trim() || 'Kho nguồn hiện chưa đủ tồn'
      });
      notify('success', `Đã từ chối yêu cầu ${rejectTarget.requestCode}.`);
      setRejectTarget(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể từ chối.');
    } finally {
      setBusy(false);
    }
  };

  const handleCancelTransferRequest = async (reqId) => {
    setBusy(true);
    try {
      await inventoryService.cancelTransferRequest(reqId, {
        reviewNote: 'Chi nhánh yêu cầu tự hủy phiếu xin hàng'
      });
      notify('success', 'Đã hủy yêu cầu xin cấp hàng.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể hủy yêu cầu.');
    } finally {
      setBusy(false);
    }
  };

  // Handlers Tab 3
  const handleToggleDefective = (sn) => {
    setSelectedDefective((prev) =>
      prev.includes(sn) ? prev.filter((x) => x !== sn) : [...prev, sn]
    );
  };

  const handleCreateRma = async (e) => {
    e.preventDefault();
    if (selectedDefective.length === 0) return;
    setBusy(true);
    try {
      const created = await inventoryService.createRmaOutbound({
        branchId: myBranchId || undefined,
        destinationType: rmaDestType,
        destinationName: rmaDestName.trim(),
        trackingNumber: rmaTracking.trim(),
        reason: rmaReason.trim(),
        serialNumbers: selectedDefective
      });
      setSelectedDefective([]);
      setRmaTracking('');
      setRmaReason('');
      notify('success', `Đã lập phiếu xuất lô RMA ${created?.rmaCode} (${created?.items?.length || 0} máy).`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể lập phiếu RMA.');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCompleteRma = async (e) => {
    e.preventDefault();
    if (!completeRmaTarget) return;
    setBusy(true);
    try {
      await inventoryService.completeRmaOutbound(completeRmaTarget._id, {
        resolutionType: rmaResolutionType,
        resolutionNote: rmaResolutionNote.trim()
      });
      notify('success', `Đã xác nhận hoàn tất phiếu RMA ${completeRmaTarget.rmaCode}!`);
      setCompleteRmaTarget(null);
      setRmaResolutionNote('');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể hoàn tất phiếu RMA.');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenMarkDefectiveModal = async () => {
    setIsMarkDefectiveOpen(true);
    setDefectSerialInput('');
    setDefectType('Lỗi kỹ thuật / Không lên nguồn');
    setDefectReason('');
    setDefectSearch('');
    setLoadingInStockSerials(true);
    try {
      const list = await inventoryService.getSerials({
        branchId: myBranchId || undefined,
        status: 'IN_STOCK'
      });
      setInStockSerials(Array.isArray(list) ? list : []);
    } catch {
      setInStockSerials([]);
    } finally {
      setLoadingInStockSerials(false);
    }
  };

  const handleConfirmMarkDefective = async (e) => {
    e.preventDefault();
    if (!defectSerialInput.trim()) return;
    setBusy(true);
    try {
      const updated = await inventoryService.markSerialDefective({
        serialNumber: defectSerialInput.trim(),
        defectType,
        reason: defectReason.trim()
      });
      notify('success', `Đã báo hỏng Serial ${updated?.serialNumber || defectSerialInput.trim().toUpperCase()} và tách khỏi tồn bán!`);
      setIsMarkDefectiveOpen(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      notify('error', err?.response?.data?.message || err?.message || 'Không thể báo hỏng Serial.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 font-sans text-slate-100">
      {/* Header */}
      {!embedded ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-cyan-400 mb-1">
              <ClipboardCheck className="w-4 h-4" />
              <span>Kiểm Soát Kho Chuỗi • UC-BM-05 &amp; UC-BM-06</span>
            </div>
            <h1 className="text-xl font-black text-white">
              Kiểm Kho Serial, Xin Cấp Hàng &amp; Xuất Hàng Lỗi RMA
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Đối chiếu tồn kho thực tế bằng mã IMEI/Serial, đề xuất điều chuyển từ HQ và gom xuất trả hàng lỗi RMA
            </p>
          </div>

          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={isLoading}
            className="self-start sm:self-auto px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs text-slate-400">
            {activeTab === 'STOCKTAKE'
              ? 'Chụp snapshot tồn kho thực tế và đối chiếu Serial/IMEI lẫn hàng quản lý số lượng.'
              : activeTab === 'REQUESTS'
              ? 'Tạo phiếu đề xuất cấp hàng Multi-SKU hoặc duyệt xuất chuyển kho 1 chạm.'
              : 'Báo hỏng máy tại kho, gom xuất lô hàng lỗi RMA và xác nhận hoàn tất.'}
          </p>
          <button
            type="button"
            onClick={() => setRefreshTick((t) => t + 1)}
            disabled={isLoading}
            className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-xl text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-cyan-400 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      )}

      {toast && (
        <div
          className={`p-3 rounded-2xl border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-emerald-950/80 border-emerald-500/40 text-emerald-300'
              : 'bg-rose-950/80 border-rose-500/40 text-rose-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Navigation Tabs (hidden when embedded in unified Hub) */}
      {!embedded && (
        <div className="flex flex-wrap gap-1.5 bg-slate-900 border border-slate-800 rounded-2xl p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab('STOCKTAKE')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'STOCKTAKE' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Barcode className="w-4 h-4" />
            <span>Kiểm Kho Serial ({stocktakes.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('REQUESTS')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'REQUESTS' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <PackagePlus className="w-4 h-4" />
            <span>Đề Xuất Cấp Hàng ({transferRequests.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('RMA')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
              activeTab === 'RMA' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Wrench className="w-4 h-4" />
            <span>Hàng Lỗi RMA ({defectiveSerials.length})</span>
          </button>
        </div>
      )}

      {/* TAB 1: KIỂM KHO SERIAL & SỐ LƯỢNG */}
      {activeTab === 'STOCKTAKE' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left: Sessions List & Create */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4">
            {isManagerOrAdmin && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2.5">
                <p className="text-xs font-bold text-white">Tạo phiên kiểm kho mới</p>
                <input
                  type="text"
                  value={newStocktakeNote}
                  onChange={(e) => setNewStocktakeNote(e.target.value)}
                  placeholder="Ghi chú đợt kiểm kho (VD: Tuần 2/11)..."
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-xs text-slate-100"
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleCreateStocktake}
                  className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-4 h-4" />
                  <span>Snapshot &amp; Bắt đầu kiểm kho</span>
                </button>
              </div>
            )}

            <div className="space-y-2 max-h-96 overflow-y-auto">
              <p className="text-[11px] font-bold uppercase text-slate-400">Danh sách phiên kiểm kê</p>
              {stocktakes.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => handleOpenStocktake(s._id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1 ${
                    selectedStocktake?._id === s._id
                      ? 'bg-blue-950/40 border-blue-500/60'
                      : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-cyan-400">{s.stocktakeCode}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        s.status === 'COMPLETED'
                          ? 'bg-emerald-500/15 text-emerald-400'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {s.status === 'COMPLETED' ? 'Đã chốt' : 'Đang quét'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Serial: {s.summary?.matchedCount || 0}/{s.summary?.expectedCount || 0} • Thiếu:{' '}
                    <span className="text-rose-400 font-bold">{s.summary?.missingCount || 0}</span>
                  </p>
                  {(s.summary?.quantitySkuCount || 0) > 0 && (
                    <p className="text-[10px] text-slate-400">
                      Hàng số lượng: {s.summary.quantitySkuCount} SKU (Lệch {s.summary.quantityDiscrepancyCount || 0})
                    </p>
                  )}
                </button>
              ))}
              {stocktakes.length === 0 && (
                <p className="text-xs text-slate-500 text-center py-6">Chưa có phiên kiểm kho nào.</p>
              )}
            </div>
          </div>

          {/* Right: Active Stocktake Scan Workspace */}
          <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            {!selectedStocktake ? (
              <div className="py-16 text-center text-xs text-slate-500">
                Chọn một phiên kiểm kho ở cột trái hoặc bấm <strong>Snapshot &amp; Bắt đầu kiểm kho</strong> để kiểm kê toàn bộ hàng hóa.
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div>
                    <h3 className="font-mono text-sm font-black text-white">
                      {selectedStocktake.stocktakeCode}
                    </h3>
                    <p className="text-xs text-slate-400">{selectedStocktake.note || 'Kiểm kê tồn kho chi nhánh'}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800">
                      Hệ thống: <strong>{selectedStocktake.summary?.expectedCount || 0}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-emerald-950/40 border border-emerald-500/30 text-emerald-300">
                      Khớp: <strong>{selectedStocktake.summary?.matchedCount || 0}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-300">
                      Thiếu: <strong>{selectedStocktake.summary?.missingCount || 0}</strong>
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-amber-950/40 border border-amber-500/30 text-amber-300">
                      Thừa: <strong>{selectedStocktake.summary?.surplusCount || 0}</strong>
                    </span>
                    {(selectedStocktake.quantityItems?.length || 0) > 0 && (
                      <span className="px-2.5 py-1 rounded-lg bg-indigo-950/40 border border-indigo-500/30 text-indigo-300">
                        Hàng số lượng: <strong>{selectedStocktake.quantityItems.length} SKU</strong> (Lệch{' '}
                        {selectedStocktake.summary?.quantityDiscrepancyCount || 0})
                      </span>
                    )}
                  </div>
                </div>

                {/* Section Switcher: Serial vs Quantity */}
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setStocktakeSection('SERIAL')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      stocktakeSection === 'SERIAL'
                        ? 'bg-cyan-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Barcode className="w-3.5 h-3.5" />
                    <span>Kiểm Serial/IMEI ({selectedStocktake.summary?.expectedCount || 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setStocktakeSection('QUANTITY')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                      stocktakeSection === 'QUANTITY'
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>Kiểm Hàng Số lượng ({selectedStocktake.quantityItems?.length || 0} SKU)</span>
                  </button>
                </div>

                {/* SECTION 1: SERIAL / IMEI */}
                {stocktakeSection === 'SERIAL' && (
                  <div className="space-y-3">
                    {selectedStocktake.status === 'IN_PROGRESS' && (
                      <form onSubmit={handleScanSubmit} className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          value={scanInput}
                          onChange={(e) => setScanInput(e.target.value)}
                          placeholder="Quét barcode hoặc nhập danh sách IMEI/Serial (cách nhau bởi dấu phẩy hoặc Enter)..."
                          className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-cyan-500"
                        />
                        <button
                          type="submit"
                          disabled={busy || !scanInput.trim()}
                          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          Ghi nhận quét
                        </button>
                      </form>
                    )}

                    {/* 3 Filter Pills + Quick Search */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSerialFilterTab('MISSING')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            serialFilterTab === 'MISSING'
                              ? 'bg-rose-600 text-white'
                              : 'bg-slate-950 border border-slate-800 text-rose-300 hover:border-rose-500/40'
                          }`}
                        >
                          Chưa quét / Thiếu ({selectedStocktake.missingSerials?.length || 0})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSerialFilterTab('MATCHED')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            serialFilterTab === 'MATCHED'
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-950 border border-slate-800 text-emerald-300 hover:border-emerald-500/40'
                          }`}
                        >
                          Đã quét khớp ({matchedSerials.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSerialFilterTab('SURPLUS')}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            serialFilterTab === 'SURPLUS'
                              ? 'bg-amber-600 text-white'
                              : 'bg-slate-950 border border-slate-800 text-amber-300 hover:border-amber-500/40'
                          }`}
                        >
                          Thừa / Ngoài DS ({selectedStocktake.surplusSerials?.length || 0})
                        </button>
                      </div>

                      <div className="relative w-full sm:w-56">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={stocktakeSearch}
                          onChange={(e) => setStocktakeSearch(e.target.value)}
                          placeholder="Tìm Serial, SKU, tên sản phẩm..."
                          className="w-full pl-8 pr-2.5 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    </div>

                    {/* Grouped Serial Cards for MISSING / MATCHED */}
                    <StocktakeSerialList
                      serialFilterTab={serialFilterTab}
                      selectedStocktake={selectedStocktake}
                      matchedSerials={matchedSerials}
                      buildGroupedSerials={buildGroupedSerials}
                      stocktakeSearch={stocktakeSearch}
                      collapsedStocktakeSkus={collapsedStocktakeSkus}
                      setCollapsedStocktakeSkus={setCollapsedStocktakeSkus}
                      busy={busy}
                      handleScanAllForSku={handleScanAllForSku}
                      handleToggleScanSerial={handleToggleScanSerial}
                    />

                    {/* SURPLUS List */}
                    {serialFilterTab === 'SURPLUS' && (() => {
                      const kw = stocktakeSearch.trim().toLowerCase();
                      const surplusList = (selectedStocktake.surplusSerials || []).filter(
                        (sn) => !kw || sn.toLowerCase().includes(kw)
                      );
                      const isEditable = selectedStocktake.status === 'IN_PROGRESS';

                      return surplusList.length === 0 ? (
                        <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-xs text-slate-500">
                          Không có Serial thừa / ngoài danh sách nào.
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5 max-h-60 overflow-y-auto p-3 rounded-xl bg-amber-950/15 border border-amber-500/30">
                          {surplusList.map((sn) => (
                            <div
                              key={sn}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-950 border border-amber-500/40 font-mono text-[11px] text-amber-200 flex items-center justify-between gap-1"
                            >
                              <span className="truncate">{sn}</span>
                              {isEditable && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleToggleScanSerial(sn, true)}
                                  title="Xóa mã thừa"
                                  className="text-amber-400 hover:text-rose-400 cursor-pointer shrink-0"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                )}

                {/* SECTION 2: QUANTITY ITEMS (HÀNG KHÔNG QUẢN LÝ SERIAL) */}
                {stocktakeSection === 'QUANTITY' && (
                  <div className="space-y-3">
                    <StocktakeQuantities
                      selectedStocktake={selectedStocktake}
                      busy={busy}
                      setDraftQuantityCounts={setDraftQuantityCounts}
                      handleSaveQuantityCounts={handleSaveQuantityCounts}
                      draftQuantityCounts={draftQuantityCounts}
                    />
                  </div>
                )}

                {selectedStocktake.status === 'IN_PROGRESS' && isManagerOrAdmin && (
                  <div className="pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={completeNote}
                      onChange={(e) => setCompleteNote(e.target.value)}
                      placeholder="Kết luận kiểm kho trước khi chốt biên bản..."
                      className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                    />
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleCompleteStocktake}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold cursor-pointer disabled:opacity-50"
                    >
                      Chốt Biên Bản Kiểm Kho
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: XIN CẤP HÀNG HQ & CHI NHÁNH (PULL TRANSFER) */}
      {activeTab === 'REQUESTS' && (() => {
        const incomingRequests = transferRequests.filter(
          (rq) => isSuperAdmin || String(rq.sourceBranchId?._id || rq.sourceBranchId) === String(myBranchId)
        );
        const outgoingRequests = transferRequests.filter(
          (rq) => isSuperAdmin || String(rq.requestingBranchId?._id || rq.requestingBranchId) === String(myBranchId)
        );
        const requestId = searchParams.get('requestId');
        const displayedRequests = (requestDirectionTab === 'INCOMING' ? incomingRequests : outgoingRequests)
          .filter((request) => !requestId || String(request._id) === requestId);

        const showCreateForm = isManagerOrAdmin && requestDirectionTab === 'OUTGOING';

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {showCreateForm && (
              <form
                onSubmit={handleCreateTransferRequest}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 h-fit"
              >
                <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                  <Send className="w-4 h-4 text-blue-400" />
                  Tạo phiếu đề xuất cấp hàng
                </h3>

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Kho nguồn cung cấp:</label>
                  <select
                    value={reqSourceBranchId}
                    onChange={(e) => setReqSourceBranchId(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  >
                    {branches
                      .filter((b) => isSuperAdmin || b._id !== myBranchId)
                      .map((b) => (
                        <option key={b._id} value={b._id}>
                          {b.name} ({b.branchCode})
                        </option>
                      ))}
                  </select>
                </div>

                {/* N-level Category Filter (stacked vertically for clear N-level readability) */}
                {reqCategoryLevels.length > 0 && (
                  <div className="space-y-1.5">
                    <label className="text-[11px] text-slate-400 block">Lọc theo Danh mục:</label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {reqCategoryLevels.map((cats, lvlIdx) => (
                        <select
                          key={lvlIdx}
                          value={reqCategoryPath[lvlIdx] || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            const nextPath = val
                              ? [...reqCategoryPath.slice(0, lvlIdx), val]
                              : reqCategoryPath.slice(0, lvlIdx);
                            setReqCategoryPath(nextPath);

                            const nextCatId = nextPath[nextPath.length - 1] || '';
                            let matchingProds = products;
                            if (nextCatId) {
                              const allowed = new Set([String(nextCatId)]);
                              const q = [String(nextCatId)];
                              while (q.length > 0) {
                                const cId = q.shift();
                                allCategories.forEach((c) => {
                                  if (String(c.parentId?._id || c.parentId || '') === cId) {
                                    allowed.add(String(c._id));
                                    q.push(String(c._id));
                                  }
                                });
                              }
                              matchingProds = products.filter((p) =>
                                allowed.has(String(p.categoryId?._id || p.categoryId || ''))
                              );
                            }
                            if (matchingProds[0]) {
                              setReqProductId(matchingProds[0]._id);
                              if (matchingProds[0].skus?.[0]) {
                                setReqSkuId(matchingProds[0].skus[0]._id);
                              }
                            }
                          }}
                          className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-[11px] text-slate-100"
                        >
                          <option value="">
                            {lvlIdx === 0 ? '-- Tất cả danh mục --' : `-- Chọn danh mục cấp ${lvlIdx + 1} --`}
                          </option>
                          {cats.map((c) => (
                            <option key={c._id} value={c._id}>
                              {lvlIdx > 0 ? `${'↳ '.repeat(lvlIdx)}${c.name}` : c.name}
                            </option>
                          ))}
                        </select>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Sản phẩm:</label>
                  <select
                    value={reqProductId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setReqProductId(pid);
                      const p = products.find((x) => x._id === pid);
                      if (p?.skus?.[0]) setReqSkuId(p.skus[0]._id);
                    }}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  >
                    {filteredReqProducts.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="text-[11px] text-slate-400 block mb-1">Biến thể SKU:</label>
                    <select
                      value={reqSkuId}
                      onChange={(e) => setReqSkuId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-slate-100"
                    >
                      {(selectedProductObj?.skus || []).map((s) => (
                        <option key={s._id} value={s._id}>
                          {s.sku}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Số lượng:</label>
                    <input
                      type="number"
                      min={1}
                      value={reqQty}
                      onChange={(e) => setReqQty(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleAddReqDraftItem}
                  className="w-full py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm sản phẩm vào phiếu</span>
                </button>

                {reqDraftItems.length > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
                    <p className="text-[11px] font-bold text-slate-300">
                      Sản phẩm trong phiếu đề xuất ({reqDraftItems.length}):
                    </p>
                    {reqDraftItems.map((it) => (
                      <div
                        key={it.productSkuId}
                        className="flex items-center justify-between gap-2 text-[11px] bg-slate-900 px-2.5 py-1.5 rounded-lg"
                      >
                        <div className="min-w-0">
                          <p className="text-white font-semibold truncate">{it.productName}</p>
                          <p className="font-mono text-cyan-300 text-[10px]">
                            {it.sku} • Số lượng: {it.quantity}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveReqDraftItem(it.productSkuId)}
                          className="p-1 text-rose-400 hover:text-rose-300 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Lý do đề xuất:</label>
                  <input
                    type="text"
                    required
                    value={reqReason}
                    onChange={(e) => setReqReason(e.target.value)}
                    placeholder="VD: Máy bán chạy, chi nhánh còn dưới 2 máy..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                >
                  Gửi phiếu đề xuất
                </button>
              </form>
            )}

            <div className={`${showCreateForm ? 'lg:col-span-2' : 'lg:col-span-3'} bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden`}>
              <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">
                  {requestDirectionTab === 'INCOMING'
                    ? 'Phiếu đề xuất từ chi nhánh khác chờ duyệt'
                    : 'Danh sách phiếu đề xuất đã gửi đi'}
                </span>
                <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setRequestDirectionTab('INCOMING')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      requestDirectionTab === 'INCOMING'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Chờ chi nhánh duyệt ({incomingRequests.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestDirectionTab('OUTGOING')}
                    className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                      requestDirectionTab === 'OUTGOING'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Phiếu đã gửi đi ({outgoingRequests.length})
                  </button>
                </div>
              </div>

              <div className="p-4 space-y-3">
                <TransferRequestRows
                  displayedRequests={displayedRequests}
                  isSuperAdmin={isSuperAdmin}
                  isManagerOrAdmin={isManagerOrAdmin}
                  myBranchId={myBranchId}
                  busy={busy}
                  handleOpenApproveModal={handleOpenApproveModal}
                  setRejectTarget={setRejectTarget}
                  setRejectNote={setRejectNote}
                  handleCancelTransferRequest={handleCancelTransferRequest}
                />
                {displayedRequests.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-500">
                    {requestDirectionTab === 'INCOMING'
                      ? 'Hiện chưa có phiếu đề xuất nào chờ chi nhánh duyệt.'
                      : 'Chưa có phiếu đề xuất cấp hàng nào được gửi đi.'}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB 3: XUẤT LÔ HÀNG LỖI RMA */}
      {activeTab === 'RMA' && (() => {
        const kw = rmaSearch.trim().toLowerCase();
        const filteredDefectives = defectiveSerials.filter(
          (sn) =>
            !kw ||
            (sn.serialNumber || '').toLowerCase().includes(kw) ||
            (sn.productName || '').toLowerCase().includes(kw) ||
            (sn.sku || '').toLowerCase().includes(kw)
        );
        const allFilteredSelected =
          filteredDefectives.length > 0 &&
          filteredDefectives.every((sn) => selectedDefective.includes(sn.serialNumber));

        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white">
                  Máy lỗi (DEFECTIVE) đang tồn tại chi nhánh ({defectiveSerials.length})
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  {isManagerOrAdmin && (
                    <button
                      type="button"
                      onClick={handleOpenMarkDefectiveModal}
                      className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Báo hỏng máy tại kho</span>
                    </button>
                  )}
                  {filteredDefectives.length > 0 && isManagerOrAdmin && (
                    <button
                      type="button"
                      onClick={() => {
                        if (allFilteredSelected) {
                          const filteredSet = new Set(filteredDefectives.map((s) => s.serialNumber));
                          setSelectedDefective((prev) => prev.filter((sn) => !filteredSet.has(sn)));
                        } else {
                          setSelectedDefective((prev) =>
                            Array.from(new Set([...prev, ...filteredDefectives.map((s) => s.serialNumber)]))
                          );
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 text-[11px] font-bold cursor-pointer"
                    >
                      {allFilteredSelected ? 'Bỏ chọn tất cả' : `Chọn tất cả (${filteredDefectives.length})`}
                    </button>
                  )}
                </div>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={rmaSearch}
                  onChange={(e) => setRmaSearch(e.target.value)}
                  placeholder="Tìm nhanh máy lỗi theo Serial, SKU hoặc Tên sản phẩm..."
                  className="w-full pl-8 pr-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="divide-y divide-slate-800/70 max-h-96 overflow-y-auto">
                {filteredDefectives.map((sn) => {
                  const checked = selectedDefective.includes(sn.serialNumber);
                  return (
                    <label
                      key={sn._id}
                      className="flex items-center justify-between py-2.5 px-2 hover:bg-slate-800/40 rounded-lg cursor-pointer text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => handleToggleDefective(sn.serialNumber)}
                          className="rounded border-slate-600"
                        />
                        <div>
                          <span className="font-mono font-bold text-rose-300">{sn.serialNumber}</span>
                          <p className="text-slate-200 font-semibold">{sn.productName}</p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">{sn.sku}</span>
                    </label>
                  );
                })}
                {filteredDefectives.length === 0 && (
                  <p className="py-10 text-center text-xs text-slate-500">
                    {defectiveSerials.length === 0
                      ? 'Hiện không có Serial lỗi (DEFECTIVE) nào cần gom xuất RMA.'
                      : 'Không tìm thấy máy lỗi nào khớp từ khóa.'}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {isManagerOrAdmin && (
                <form
                  onSubmit={handleCreateRma}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <h3 className="text-sm font-bold text-white">Lập Phiếu Xuất Trả RMA ({selectedDefective.length} máy)</h3>
                  <select
                    value={rmaDestType}
                    onChange={(e) => setRmaDestType(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  >
                    <option value="HQ_CENTER">Gửi về Kho Tổng HQ</option>
                    <option value="BRAND_SERVICE">Gửi Trung tâm Bảo hành Hãng</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={rmaDestName}
                    onChange={(e) => setRmaDestName(e.target.value)}
                    placeholder="Tên trung tâm / kho nhận RMA"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  />
                  <input
                    type="text"
                    value={rmaTracking}
                    onChange={(e) => setRmaTracking(e.target.value)}
                    placeholder="Mã vận đơn chuyển phát (tùy chọn)"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-slate-100"
                  />
                  <input
                    type="text"
                    required
                    value={rmaReason}
                    onChange={(e) => setRmaReason(e.target.value)}
                    placeholder="Ghi chú lô hàng lỗi..."
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100"
                  />
                  <button
                    type="submit"
                    disabled={busy || selectedDefective.length === 0}
                    className="w-full py-2.5 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl text-xs cursor-pointer disabled:opacity-50"
                  >
                    Xuất Lô Hàng Lỗi RMA
                  </button>
                </form>
              )}

              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-2.5">
                <p className="text-xs font-bold text-slate-300">Lịch sử phiếu xuất RMA ({rmaHistory.length})</p>
                <div className="space-y-2 max-h-96 overflow-y-auto text-xs pr-0.5">
                  <RmaHistoryRows
                    rmaHistory={rmaHistory}
                    expandedRmaId={expandedRmaId}
                    setExpandedRmaId={setExpandedRmaId}
                    isManagerOrAdmin={isManagerOrAdmin}
                    busy={busy}
                    setCompleteRmaTarget={setCompleteRmaTarget}
                    setRmaResolutionType={setRmaResolutionType}
                    setRmaResolutionNote={setRmaResolutionNote}
                  />
                  {rmaHistory.length === 0 && (
                    <p className="text-center text-slate-500 py-4">Chưa có phiếu xuất RMA nào.</p>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Duyệt & Xuất chuyển kho tự động (1 chạm) */}
      <TransferApprovalModal
        approveTarget={approveTarget}
        setApproveTarget={setApproveTarget}
        handleConfirmApprove={handleConfirmApprove}
        approveLoadingSerials={approveLoadingSerials}
        products={products}
        approveAvailableSerials={approveAvailableSerials}
        approveSelectedSerials={approveSelectedSerials}
        setApproveSelectedSerials={setApproveSelectedSerials}
        approveNote={approveNote}
        setApproveNote={setApproveNote}
        busy={busy}
      />

      {/* Modal: Từ chối yêu cầu xin cấp hàng */}
      <TransferRejectionModal
        rejectTarget={rejectTarget}
        setRejectTarget={setRejectTarget}
        handleConfirmReject={handleConfirmReject}
        rejectNote={rejectNote}
        setRejectNote={setRejectNote}
        busy={busy}
      />

      {/* Modal: Xác nhận Hoàn tất xử lý lô RMA */}
      <CompleteRmaModal
        completeRmaTarget={completeRmaTarget}
        setCompleteRmaTarget={setCompleteRmaTarget}
        handleConfirmCompleteRma={handleConfirmCompleteRma}
        rmaResolutionType={rmaResolutionType}
        setRmaResolutionType={setRmaResolutionType}
        rmaResolutionNote={rmaResolutionNote}
        setRmaResolutionNote={setRmaResolutionNote}
        busy={busy}
      />

      {/* Modal: Báo hỏng máy tại kho (IN_STOCK -> DEFECTIVE) */}
      <MarkDefectiveModal
        isMarkDefectiveOpen={isMarkDefectiveOpen}
        setIsMarkDefectiveOpen={setIsMarkDefectiveOpen}
        handleConfirmMarkDefective={handleConfirmMarkDefective}
        defectSerialInput={defectSerialInput}
        setDefectSerialInput={setDefectSerialInput}
        inStockSerials={inStockSerials}
        defectSearch={defectSearch}
        setDefectSearch={setDefectSearch}
        loadingInStockSerials={loadingInStockSerials}
        defectType={defectType}
        setDefectType={setDefectType}
        defectReason={defectReason}
        setDefectReason={setDefectReason}
        busy={busy}
      />
    </div>
  );
};

export default BranchStocktakePage;

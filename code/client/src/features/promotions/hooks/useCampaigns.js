import { useEffect, useState } from 'react';
import { getSelectedBranchId } from '../../../utils/selectedBranch.js';
import { promotionService } from '../services/promotionService.js';

export default function useCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [branchId, setBranchId] = useState(getSelectedBranchId);

  useEffect(() => {
    let controller;
    const refresh = async () => {
      controller?.abort();
      controller = new AbortController();
      const { signal } = controller;
      try {
        const offers = await promotionService.campaigns(signal);
        if (!signal.aborted) setCampaigns(offers);
      } catch {
        if (!signal.aborted) setCampaigns([]);
      }
    };
    const onBranchChange = () => setBranchId(getSelectedBranchId());
    refresh();
    window.addEventListener('techone-branch-changed', onBranchChange);
    window.addEventListener('focus', refresh);
    return () => {
      controller.abort();
      window.removeEventListener('techone-branch-changed', onBranchChange);
      window.removeEventListener('focus', refresh);
    };
  }, []);

  const cardCampaigns = campaigns.filter((offer) =>
    Array.isArray(offer.categoryIds) && Array.isArray(offer.skuIds) &&
    (!offer.branchIds?.length || offer.branchIds.includes(branchId))
  );
  return { campaigns, cardCampaigns };
}

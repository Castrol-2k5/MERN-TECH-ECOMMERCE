import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  User,
  Branch,
  Category,
  Product,
  BranchInventory,
  Serial,
  Order,
  WarrantyTicket,
  Session,
  StockTransfer,
  Stocktake,
  TransferRequest,
  RmaOutbound,
  ApprovalRequest,
  Complaint,
  WorkSchedule,
  Vendor,
  PurchaseOrder,
  BranchExpense,
  Cart,
  OrderReview,
  PosShift,
  InterBranchSettlement,
  AuditLog,
  Promotion,
  PromotionRedemption,
  Delivery,
  LoyaltyAccount,
  LoyaltyProgram,
  LoyaltyReward
} from '../models/index.js';
import { BranchCashDeposit } from '../modules/accounting/branchCashDeposit.model.js';
import { seedMasterData } from './seed/01-master.seed.js';
import { seedSupplyChain } from './seed/02-supply-chain.seed.js';
import { seedSalesAndCash } from './seed/03-sales-and-cash.seed.js';
import { seedOpsFinanceHr } from './seed/04-ops-finance-hr.seed.js';
import { seedAftersalesAndAudit } from './seed/05-aftersales-audit.seed.js';
import { seedGrowthAndDelivery } from './seed/06-growth-delivery.seed.js';
import { verifySeedIntegrity } from './seed/verifySeedIntegrity.js';

dotenv.config();

const MONGODB_URI =
  process.env.MONGODB_URI ||
  'mongodb://127.0.0.1:27017/mern_techstore_dev?replicaSet=rs0&directConnection=true';

export async function seedDatabase({ connect = true, disconnect = true } = {}) {
  if (connect) {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI, { autoIndex: true });
    console.log(`✓ Connected to ${mongoose.connection.name}`);
  }

  console.log('🧹 Cleaning up existing data in all 31 collections...');
  await Promise.all([
    User.deleteMany({}),
    Branch.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    BranchInventory.deleteMany({}),
    StockTransfer.deleteMany({}),
    Stocktake.deleteMany({}),
    TransferRequest.deleteMany({}),
    RmaOutbound.deleteMany({}),
    Serial.deleteMany({}),
    Order.deleteMany({}),
    WarrantyTicket.deleteMany({}),
    Session.deleteMany({}),
    PosShift.deleteMany({}),
    InterBranchSettlement.deleteMany({}),
    BranchCashDeposit.deleteMany({}),
    ApprovalRequest.deleteMany({}),
    Complaint.deleteMany({}),
    WorkSchedule.deleteMany({}),
    Vendor.deleteMany({}),
    PurchaseOrder.deleteMany({}),
    BranchExpense.deleteMany({}),
    Cart.deleteMany({}),
    OrderReview.deleteMany({}),
    Promotion.deleteMany({}),
    PromotionRedemption.deleteMany({}),
    Delivery.deleteMany({}),
    LoyaltyAccount.deleteMany({}),
    LoyaltyProgram.deleteMany({}),
    LoyaltyReward.deleteMany({}),
    AuditLog.collection.drop().catch(() => {})
  ]);

  // Ensure indexes are properly synced (especially 2dsphere and unique constraints)
  await Promise.all([
    Branch.syncIndexes(),
    User.syncIndexes(),
    Category.syncIndexes(),
    Product.syncIndexes(),
    BranchInventory.syncIndexes(),
    StockTransfer.syncIndexes(),
    Stocktake.syncIndexes(),
    TransferRequest.syncIndexes(),
    RmaOutbound.syncIndexes(),
    Serial.syncIndexes(),
    Order.syncIndexes(),
    WarrantyTicket.syncIndexes(),
    Session.syncIndexes(),
    PosShift.syncIndexes(),
    InterBranchSettlement.syncIndexes(),
    BranchCashDeposit.syncIndexes(),
    ApprovalRequest.syncIndexes(),
    Complaint.syncIndexes(),
    WorkSchedule.syncIndexes(),
    Vendor.syncIndexes(),
    PurchaseOrder.syncIndexes(),
    BranchExpense.syncIndexes(),
    Cart.syncIndexes(),
    OrderReview.syncIndexes(),
    Promotion.syncIndexes(),
    PromotionRedemption.syncIndexes(),
    Delivery.syncIndexes(),
    LoyaltyAccount.syncIndexes(),
    LoyaltyProgram.syncIndexes(),
    LoyaltyReward.syncIndexes(),
    AuditLog.syncIndexes()
  ]);

  // Pipeline 7 tầng dữ liệu chuẩn hóa (Master -> Supply Chain -> Sales & Cash -> Ops/Finance/HR -> Aftersales/Audit -> Growth/Delivery -> Verify)
  const { branches, users, categories, products, skuIndex, vendors } = await seedMasterData();
  const { purchaseOrders, transfers } = await seedSupplyChain({ branches, users, skuIndex, vendors });
  const {
    shifts,
    orders,
    settlements,
    deliveries,
    cashDeposits,
    loyaltyAccounts,
    openShiftQ1
  } = await seedSalesAndCash({
    branches,
    users,
    skuIndex,
    promotions,
    loyaltyRewards
  });
  const { expenses, approvals, transferRequests, rmaOutbound, stocktake, schedules } =
    await seedOpsFinanceHr({ branches, users, skuIndex, openShiftQ1, orders });
  const { warrantyTickets, complaints, reviews, auditLogs } = await seedAftersalesAndAudit({
    branches,
    users,
    skuIndex,
    orders
  });
  const { promotions, rewards, deliveries } = await seedGrowthAndDelivery({
    branches,
    users,
    categories,
    orders
  });

  await verifySeedIntegrity();

  console.log('\n======================================================');
  console.log('🎉 SEEDING 7 TẦNG HOÀN TẤT & ĐẠT CHUẨN 12/12 BẤT BIẾN!');
  console.log(`- Chi nhánh: ${branches.all.length} (BR-HQ + 4 Showroom: Q1, Thủ Đức, Tân Bình, Hà Nội)`);
  console.log(`- Tài khoản: ${users.all.length} (gồm Admin, Manager, Staff, Shipper, Customer | pass: 123456)`);
  console.log(`- Sản phẩm: ${products.length} (${skuIndex.size} SKU) | NCC: ${vendors.all.length}`);
  console.log(`- Khuyến mãi & Loyalty: ${promotions.all.length} Promotion, ${loyaltyRewards.length} Reward, ${loyaltyAccounts.length} Ví điểm`);
  console.log(`- Chuỗi cung ứng: ${purchaseOrders.length} PO, ${transfers.length} StockTransfer`);
  console.log(`- Bán hàng, Giao vận & Quỹ: ${shifts.length} PosShift, ${orders.length} Order, ${deliveries.length} Delivery, ${cashDeposits.length} SafeDeposit, ${settlements.length} Settlement`);
  console.log(
    `- Vận hành/HR/Hậu mãi: ${expenses.length} OPEX, ${approvals.length} Approval, ${transferRequests.length} TransferReq, 1 RMA (${rmaOutbound.rmaCode}), 1 Stocktake (${stocktake.stocktakeCode}), ${schedules.length} WorkSchedule`
  );
  console.log(
    `- Bảo hành & Kiểm toán: ${warrantyTickets.length} WarrantyTicket, ${complaints.length} Complaint, ${reviews.length} OrderReview, ${auditLogs.length} AuditLog`
  );
  console.log(
    `- Tăng trưởng & Giao vận: ${promotions.length} Promotion, ${rewards.length} LoyaltyReward, ${deliveries.length} Delivery`
  );
  console.log('======================================================\n');

  if (disconnect) {
    await mongoose.disconnect();
  }
}

const isCliRun =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isCliRun) {
  seedDatabase().catch((err) => {
    console.error('❌ Lỗi khi chạy Seeding:', err);
    process.exit(1);
  });
}

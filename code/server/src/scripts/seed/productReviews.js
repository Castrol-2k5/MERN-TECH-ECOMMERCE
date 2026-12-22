import { ProductReview } from '../../modules/reviews/productReview.model.js';

const experiences = [
  [/^Laptop/i, 'Mở nhiều tab khi học online vẫn mượt, bàn phím gõ lâu không mỏi.', 'Quạt nghe rõ khi chạy tác vụ nặng, còn dùng văn phòng thì khá êm.'],
  [/^Màn/i, 'Chữ hiển thị rõ, chia đôi màn hình làm việc rất tiện.', 'Màu ổn sau khi chỉnh lại độ sáng cho phòng làm việc.'],
  [/^Chuột/i, 'Rê chuột chính xác, nút bấm phản hồi nhanh khi chơi game.', 'Cầm vừa tay, tiếng click hơi rõ khi dùng ban đêm.'],
  [/^Bàn phím/i, 'Phím nảy đều, gõ văn bản dài khá thoải mái.', 'Bố cục phím dễ làm quen, phím cách hơi ồn.'],
  [/^(Tai nghe|Loa)/i, 'Nghe giọng nói rõ, mở nhạc ở âm lượng vừa không bị rè.', 'Dải trầm hơi mạnh so với gu của mình, nghe nhạc nhẹ vẫn ổn.'],
  [/^(Cáp|Hub|Pin)/i, 'Đầu cắm vừa khít, kết nối ổn định khi sử dụng hằng ngày.', 'Hoàn thiện khá chắc chắn, mang theo đi làm tiện.'],
  [/./, 'Màn hình rõ, chuyển qua lại giữa các ứng dụng khá nhanh.', 'Dùng xem video và đọc tin tốt, máy hơi ấm khi chơi game lâu.']
];
const extras = [
  'Mình đã dùng hơn một tuần, các chức năng cơ bản hoạt động ổn định.',
  'Bề mặt dễ bám dấu tay, cần lau thường xuyên để giữ sạch.',
  'Thiết kế đẹp hơn mình nghĩ, các chi tiết ghép nối chắc chắn.',
  'Mình mất chút thời gian làm quen ban đầu, sau đó dùng khá tiện.',
  'Sản phẩm đúng mô tả, chất lượng hoàn thiện tốt trong tầm giá.',
  'Hướng dẫn đi kèm hơi ngắn, mình phải xem thêm cách sử dụng.'
];

export async function seedProductReviews(products) {
  if (process.env.NODE_ENV === 'production') return;
  const operations = products.flatMap(({ _id, name }) => {
    const [, positive, note] = experiences.find(([pattern]) => pattern.test(name));
    const n = parseInt(String(_id).slice(-4), 16);
    const examples = [[5, positive], [4, note], [n % 3 ? 5 : 3, extras[n % 3 ? 4 : 1]]];
    if (n % 2) examples.push([4, extras[3]]);
    if (n % 4 === 1) examples.push([5, extras[2]], [4, extras[0]], [3, extras[5]]);
    return examples.map(([rating, comment], i) => {
      const filter = { productId: _id, isDemo: true, demoKey: String(i) };
      const createdAt = new Date(Date.now() - (1 + n % 7 + i * 4) * 86400000);
      return { updateOne: {
        filter, upsert: true, timestamps: false,
        update: { $setOnInsert: { ...filter, rating, comment, createdAt, updatedAt: createdAt } }
      } };
    });
  });
  if (operations.length) await ProductReview.bulkWrite(operations);
}

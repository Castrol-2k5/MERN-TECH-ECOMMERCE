/**
 * Mở rộng danh mục thêm 24 sản phẩm trải đều toàn bộ 8 phân khúc giá
 * (<2tr, 2-5tr, 5-10tr, 10-15tr, 15-20tr, 20-30tr, 30-40tr, >40tr)
 * và phủ kín tất cả danh mục sản phẩm.
 */
export function buildExpandedProducts(categories, oid) {
  const {
    catLaptopGaming,
    catLaptopOffice,
    catIphone,
    catAndroid,
    catTablet,
    catMonitors,
    catAudio,
    catGamingGear
  } = categories;

  return [
    // =========================================================================
    // PHÂN KHÚC DƯỚI 2 TRIỆU (+5 SP)
    // =========================================================================
    {
      name: 'Cáp Sạc Nhanh Anker PowerLine III Flow USB-C 100W 1.8m',
      slug: 'cap-sac-nhanh-anker-powerline-iii-100w',
      brand: 'Anker',
      categoryId: catGamingGear._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Cáp bọc silicone siêu mềm chống rối, hỗ trợ sạc nhanh Power Delivery 100W cho MacBook, iPad và smartphone.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_6__3.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_1__3.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_1__2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_4__2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_2__2.png'
      ],
      attributes: [
        { key: 'connection_type', value: 'USB-C to USB-C 100W' },
        { key: 'led_rgb', value: 'Không' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Midnight Black', 'Cloud White'] }],
      skus: [
        {
          _id: oid(),
          sku: 'ANKER-CABLE-100W-BLK',
          price: 550000,
          salePrice: 490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_6__3.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Midnight Black' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'ANKER-CABLE-100W-WHT',
          price: 550000,
          salePrice: 490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/_/n/_ng_h_1__3.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Cloud White' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Pin Sạc Dự Phòng Anker PowerCore Select 20000mAh 30W',
      slug: 'pin-sac-du-phong-anker-20000mah-30w',
      brand: 'Anker',
      categoryId: catGamingGear._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Dung lượng 20.000mAh hỗ trợ sạc nhanh PD 30W, 2 cổng USB-C và 1 cổng USB-A, bảo vệ đa tầng MultiProtect.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/f/r/frame_1_11__2_4.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/f/r/frame_1_13__1_3.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/p/i/pin-sac-du-phong-anker-powercore-a1384-2c1a-30w-20000mah_2_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/p/i/pin-sac-du-phong-anker-powercore-a1384-2c1a-30w-20000mah_4_.png'
      ],
      attributes: [
        { key: 'connection_type', value: 'USB-C PD 30W / USB-A' },
        { key: 'led_rgb', value: 'Đèn LED báo pin' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'ANKER-PB20K-30W-BLK',
          price: 1190000,
          salePrice: 950000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/f/r/frame_1_11__2_4.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Hub Chuyển Đổi Ugreen Revodok Pro 9-in-1 USB-C 4K 60Hz',
      slug: 'hub-chuyen-doi-ugreen-revodok-9in1',
      brand: 'Ugreen',
      categoryId: catGamingGear._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Mở rộng 9 cổng kết nối gồm HDMI 4K@60Hz, LAN Gigabit, PD 100W, SD/TF và 3 cổng USB 3.2 tốc độ cao.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/c/o/cong-chuyen-doi-ugreen-9-in-1-sac-pd-100w-cm498-15600_5_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/c/o/cong-chuyen-doi-ugreen-9-in-1-sac-pd-100w-cm498-15600_4_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/g/r/group_561_47__8.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/c/o/cong-chuyen-doi-ugreen-9-in-1-sac-pd-100w-cm498-15600_2__2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/c/o/cong-chuyen-doi-ugreen-9-in-1-sac-pd-100w-cm498-15600_2_.png'
      ],
      attributes: [
        { key: 'connection_type', value: 'USB-C / HDMI 4K / LAN / PD 100W' },
        { key: 'led_rgb', value: 'Không' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'UGREEN-HUB-9IN1-GRY',
          price: 1390000,
          salePrice: 1190000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/c/o/cong-chuyen-doi-ugreen-9-in-1-sac-pd-100w-cm498-15600_5_.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Tai Nghe True Wireless JBL Tune Buds Chống Ồn Chủ Động',
      slug: 'tai-nghe-jbl-tune-buds-anc',
      brand: 'JBL',
      categoryId: catAudio._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Âm trầm JBL Pure Bass đặc trưng, chống ồn chủ động ANC, kháng nước bụi IP54 và tổng thời lượng pin 48 giờ.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_-_2023-05-30t082102.778.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/h/thi_t_k_ch_a_c_t_n_17_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tai-nghe-bluetooth-jbl-tune-buds-ksp.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tai-nghe-bluetooth-jbl-tune-buds_4_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tai-nghe-bluetooth-jbl-tune-buds_7_.png'
      ],
      attributes: [
        { key: 'audio_type', value: 'In-Ear True Wireless' },
        { key: 'connection_type', value: 'Bluetooth 5.3' },
        { key: 'battery_life', value: '48 giờ (kèm hộp sạc)' },
        { key: 'anc', value: 'Có (Active Noise Cancelling)' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Black', 'White'] }],
      skus: [
        {
          _id: oid(),
          sku: 'JBL-TUNEBUDS-BLK',
          price: 1790000,
          salePrice: 1390000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_-_2023-05-30t082102.778.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Black' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'JBL-TUNEBUDS-WHT',
          price: 1790000,
          salePrice: 1390000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/h/thi_t_k_ch_a_c_t_n_17_.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'White' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Bàn Phím Cơ Không Dây Akko 3068B Plus Black & Gold',
      slug: 'ban-phim-co-akko-3068b-plus',
      brand: 'Akko',
      categoryId: catGamingGear._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Layout 65% nhỏ gọn, 3 chế độ kết nối (Bluetooth 5.0, Wireless 2.4GHz, Type-C), hotswap 5 pin và keycap PBT Double-shot.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-4.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-6.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-7.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-5.png'
      ],
      attributes: [
        { key: 'connection_type', value: '3 Modes (BT 5.0 / 2.4GHz / Type-C)' },
        { key: 'switch_type', value: 'Akko CS Jelly Pink' },
        { key: 'led_rgb', value: 'RGB Per-Key' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'AKKO-3068B-BLKGOLD',
          price: 1890000,
          salePrice: 1650000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/b/a/ban-phim-co-akko-3068b-black-gold-2.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 2 – 5 TRIỆU (+3 SP)
    // =========================================================================
    {
      name: 'Màn Hình Văn Phòng Xiaomi Monitor A24i 23.8 inch FHD 100Hz',
      slug: 'man-hinh-xiaomi-a24i-24-100hz',
      brand: 'Xiaomi',
      categoryId: catMonitors._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Thiết kế siêu mỏng 7.5mm, tấm nền IPS chuẩn màu 99% sRGB, tần số quét 100Hz mượt mà cho văn phòng và giải trí.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/_/m_n_h_nh_xiaomi_a24i_24_inch_-_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/_/m_n_h_nh_xiaomi_a24i_24_inch_-_2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/_/m_n_h_nh_xiaomi_a24i_24_inch_-_3.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_-_2024-03-14t213532.152.png'
      ],
      attributes: [
        { key: 'screen_size', value: '23.8 inch' },
        { key: 'resolution', value: 'Full HD (1920x1080)' },
        { key: 'panel_type', value: 'IPS 99% sRGB' },
        { key: 'refresh_rate', value: '100Hz' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'XIAOMI-A24I-100HZ',
          price: 2790000,
          salePrice: 2490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/m/_/m_n_h_nh_xiaomi_a24i_24_inch_-_1.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Loa Bluetooth Di Động JBL Flip 6 Kháng Nước IP67',
      slug: 'loa-bluetooth-jbl-flip-6',
      brand: 'JBL',
      categoryId: catAudio._id,
      isSerialManaged: false,
      isActive: true,
      description: 'Hệ thống loa 2 đường tiếng công suất 30W RMS, chống nước bụi IP67, kết nối PartyBoost và pin 12 giờ.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/3/_/3_jbl_flip6_front_black_29509_x2.png',
        'https://www.jbl.at/dw/image/v2/BFND_PRD/on/demandware.static/-/Sites-masterCatalog_Harman/default/dwdd53473b/JBL_FLIP6_SQUAD_HERO_31828_x1.png?sh=680&sw=680',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/o/loa-bluetooth-jbl-flip-6-ksp_2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/j/b/jbl_flip_6_5.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/j/b/jbl_flip_6_6.png'
      ],
      attributes: [
        { key: 'audio_type', value: 'Loa Bluetooth di động 30W' },
        { key: 'connection_type', value: 'Bluetooth 5.1' },
        { key: 'battery_life', value: '12 giờ' },
        { key: 'anc', value: 'Không' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Black', 'Squad Camo'] }],
      skus: [
        {
          _id: oid(),
          sku: 'JBL-FLIP6-BLK',
          price: 3190000,
          salePrice: 2890000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/3/_/3_jbl_flip6_front_black_29509_x2.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Black' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'JBL-FLIP6-CAMO',
          price: 3190000,
          salePrice: 2890000,
          images: ['https://www.jbl.at/dw/image/v2/BFND_PRD/on/demandware.static/-/Sites-masterCatalog_Harman/default/dwdd53473b/JBL_FLIP6_SQUAD_HERO_31828_x1.png?sh=680&sw=680'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Squad Camo' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Xiaomi Redmi Note 14 8GB/128GB Chính Hãng',
      slug: 'xiaomi-redmi-note-14-8-128',
      brand: 'Xiaomi',
      categoryId: catAndroid._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình AMOLED 120Hz siêu sáng, camera AI 108MP, pin 5500mAh sạc nhanh 33W cực bền bỉ trong tầm giá phổ thông.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-xiaomi-redmi-note-14_1.png',
        'https://www.ourfriday.co.uk/image/cache/catalog/Xiaomi/SIM-Free-Redmi-Note-14-128GB-AI-Mobile-Phone-Blue-7-800x800h.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_redmi_note_14_6gb_128gb_-_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_redmi_note_14_6gb_128gb_-_2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_redmi_note_14_6gb_128gb_-_3.png'
      ],
      attributes: [
        { key: 'screen_size', value: '6.67 inch AMOLED 120Hz' },
        { key: 'storage', value: '128GB' },
        { key: 'ram', value: '8GB' },
        { key: 'chipset', value: 'Helio G99-Ultra' },
        { key: 'camera', value: '108MP AI' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Midnight Black', 'Ocean Blue'] }],
      skus: [
        {
          _id: oid(),
          sku: 'REDMI-N14-128-BLK',
          price: 4990000,
          salePrice: 4590000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-xiaomi-redmi-note-14_1.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Midnight Black' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'REDMI-N14-128-BLU',
          price: 4990000,
          salePrice: 4590000,
          images: ['https://www.ourfriday.co.uk/image/cache/catalog/Xiaomi/SIM-Free-Redmi-Note-14-128GB-AI-Mobile-Phone-Blue-7-800x800h.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Ocean Blue' }],
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 5 – 10 TRIỆU (+3 SP)
    // =========================================================================
    {
      name: 'Màn Hình Gaming LG UltraGear 27GS60F 27 inch IPS 180Hz 1ms',
      slug: 'man-hinh-lg-ultragear-27gs60f-180hz',
      brand: 'LG',
      categoryId: catMonitors._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Tấm nền IPS 1ms GtG, tần số quét 180Hz, hỗ trợ NVIDIA G-Sync Compatible và AMD FreeSync cho game thủ Esports.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_10__5_125.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_12__8_58.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_13__8_51.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_14__9_54.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_11__7_71.png'
      ],
      attributes: [
        { key: 'screen_size', value: '27 inch' },
        { key: 'resolution', value: 'Full HD (1920x1080)' },
        { key: 'panel_type', value: 'IPS 1ms GtG' },
        { key: 'refresh_rate', value: '180Hz' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'LG-27GS60F-180HZ',
          price: 7290000,
          salePrice: 6490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_10__5_125.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Samsung Galaxy A35 5G 8GB/128GB Chính Hãng',
      slug: 'samsung-galaxy-a35-5g-128gb',
      brand: 'Samsung',
      categoryId: catAndroid._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Mặt lưng kính Gorilla Glass Victus+, kháng nước IP67, màn hình Super AMOLED 120Hz và camera 50MP chống rung OIS.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/a/m/amsung-galaxy-a35_2__1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/a/m/amsung-galaxy-a35_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung-galaxy-a35_4_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung-galaxy-a35_2_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung-galaxy-a35_1_.png'
      ],
      attributes: [
        { key: 'screen_size', value: '6.6 inch Super AMOLED 120Hz' },
        { key: 'storage', value: '128GB' },
        { key: 'ram', value: '8GB' },
        { key: 'chipset', value: 'Exynos 1380 5G' },
        { key: 'camera', value: '50MP OIS' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Awesome Navy', 'Awesome Iceblue'] }],
      skus: [
        {
          _id: oid(),
          sku: 'SS-A35-128-NVY',
          price: 7990000,
          salePrice: 6990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/a/m/amsung-galaxy-a35_2__1.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Awesome Navy' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'SS-A35-128-ICE',
          price: 7990000,
          salePrice: 6990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/a/m/amsung-galaxy-a35_1.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Awesome Iceblue' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Apple iPad Gen 10 10.9 inch Wi-Fi 64GB Chính Hãng VN/A',
      slug: 'ipad-gen-10-10-9-wifi-64gb',
      brand: 'Apple',
      categoryId: catTablet._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Thiết kế viền mỏng toàn màn hình Liquid Retina 10.9 inch, chip A14 Bionic mạnh mẽ, cổng USB-C tiện lợi cho học tập.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/b/_/b_ccc.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/n/xnah_d_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad_gen_10_64gb_-_121.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad_gen_10_64gb_-_2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad_gen_10_64gb_-_6.png'
      ],
      attributes: [
        { key: 'screen_size', value: '10.9 inch Liquid Retina' },
        { key: 'storage', value: '64GB' },
        { key: 'chipset', value: 'Apple A14 Bionic' },
        { key: 'connectivity', value: 'Wi-Fi 6' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Silver', 'Blue'] }],
      skus: [
        {
          _id: oid(),
          sku: 'IPAD-GEN10-64-SLV',
          price: 9490000,
          salePrice: 8490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/b/_/b_ccc.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Silver' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'IPAD-GEN10-64-BLU',
          price: 9490000,
          salePrice: 8490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/x/n/xnah_d_.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Blue' }],
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 10 – 15 TRIỆU (+4 SP)
    // =========================================================================
    {
      name: 'Xiaomi Pad 6S Pro 12.4 inch 8GB/256GB Snapdragon 8 Gen 2',
      slug: 'xiaomi-pad-6s-pro-256gb',
      brand: 'Xiaomi',
      categoryId: catTablet._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình 3K 144Hz siêu mượt, chip Snapdragon 8 Gen 2, pin 10.000mAh kèm sạc siêu nhanh HyperCharge 120W.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_pad_6s_pro_wifi_8gb_256gb_-_5.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/may-tinh-bang-xiaomi-pad-6s-pro_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/may-tinh-bang-xiaomi-pad-6s-pro_3__1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/may-tinh-bang-xiaomi-pad-6s-pro_2__1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_pad_6s_pro_wifi_8gb_256gb_-_3.png'
      ],
      attributes: [
        { key: 'screen_size', value: '12.4 inch 3K 144Hz' },
        { key: 'storage', value: '256GB' },
        { key: 'chipset', value: 'Snapdragon 8 Gen 2' },
        { key: 'connectivity', value: 'Wi-Fi 7' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'XIAOMI-PAD6SP-256',
          price: 12490000,
          salePrice: 10990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/x/i/xiaomi_pad_6s_pro_wifi_8gb_256gb_-_5.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Laptop Acer Aspire 5 Spin 14 Core i5-1335U 16GB/512GB',
      slug: 'laptop-acer-aspire-5-i5-16gb',
      brand: 'Acer',
      categoryId: catLaptopOffice._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Laptop sinh viên & văn phòng mỏng nhẹ, RAM 16GB sẵn sàng đa nhiệm, SSD NVMe 512GB tốc độ cao.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_16__3_8.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_17__4_8.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_19__1_7.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_20__3_6.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_18__2_8.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i5-1335U' },
        { key: 'ram', value: '16GB' },
        { key: 'screen_size', value: '14 inch Full HD IPS' },
        { key: 'storage', value: '512GB SSD' },
        { key: 'weight', value: '1.48 kg' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'ACER-ASP5-I5-16-512',
          price: 13990000,
          salePrice: 11990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_16__3_8.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Apple iPhone 13 128GB Chính Hãng VN/A',
      slug: 'iphone-13-128gb-vna',
      brand: 'Apple',
      categoryId: catIphone._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Chip Apple A15 Bionic bền bỉ, màn hình Super Retina XDR OLED 6.1 inch, cụm camera kép quay phim Điện ảnh.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/_/e/_en_2_5.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/r/tr_ng_5.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone-13_2_2.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone_13_pdp_position-1b_color_midnight__vn.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone_13_pdp_position-2_size_comparison__vn.png'
      ],
      attributes: [
        { key: 'screen_size', value: '6.1 inch OLED' },
        { key: 'storage', value: '128GB' },
        { key: 'color', value: 'Midnight / Starlight' },
        { key: 'chipset', value: 'Apple A15 Bionic' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Midnight', 'Starlight'] }],
      skus: [
        {
          _id: oid(),
          sku: 'IP13-128GB-MID',
          price: 14990000,
          salePrice: 12990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/_/e/_en_2_5.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Midnight' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'IP13-128GB-STL',
          price: 14990000,
          salePrice: 12990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/r/tr_ng_5.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Starlight' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Laptop ASUS Vivobook 15 OLED Core i5-13500H 16GB/512GB',
      slug: 'laptop-asus-vivobook-15-oled-i5',
      brand: 'ASUS',
      categoryId: catLaptopOffice._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình Lumina OLED 100% DCI-P3 rực rỡ, vi xử lý Intel Core i5 dòng H hiệu năng cao cho thiết kế 2D và lập trình.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_5__9_265.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_2__9_226.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_10__5_193.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_8__6_210.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_9__9_187.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i5-13500H' },
        { key: 'ram', value: '16GB' },
        { key: 'screen_size', value: '15.6 inch OLED' },
        { key: 'storage', value: '512GB SSD' },
        { key: 'weight', value: '1.7 kg' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'ASUS-VIVO15-OLED-I5',
          price: 15990000,
          salePrice: 13990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_5__9_265.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 15 – 20 TRIỆU (+3 SP)
    // =========================================================================
    {
      name: 'Samsung Galaxy Tab S9 FE+ 12.4 inch Wi-Fi 128GB (Kèm S Pen)',
      slug: 'samsung-galaxy-tab-s9-fe-plus-128gb',
      brand: 'Samsung',
      categoryId: catTablet._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình lớn 12.4 inch 90Hz kèm bút S Pen kháng nước IP68, chế độ Samsung DeX biến thành máy tính làm việc di động.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tab-s9-fe-plus-xam_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/g/a/galaxy-tab-fe-plus-xanh-mint-7.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/g/a/galaxy-tab-fe-plus-xanh-mint-9.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tab-s9-fe-plus-xanh.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tab-s9-fe-plus-xam.png'
      ],
      attributes: [
        { key: 'screen_size', value: '12.4 inch 90Hz' },
        { key: 'storage', value: '128GB' },
        { key: 'chipset', value: 'Exynos 1380' },
        { key: 'connectivity', value: 'Wi-Fi 6 + S Pen' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'SS-TABS9FEP-128-GRY',
          price: 16990000,
          salePrice: 15490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/a/tab-s9-fe-plus-xam_1.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },
    {
      name: 'Apple iPhone 14 128GB Chính Hãng VN/A',
      slug: 'iphone-14-128gb-vna',
      brand: 'Apple',
      categoryId: catIphone._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình Super Retina XDR 6.1 inch, chip A15 Bionic 5 nhân GPU, camera Photonic Engine chụp đêm sắc nét và tính năng Phát hiện va chạm.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/p/h/photo_2022-09-28_21-58-57_2.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/p/h/photo_2022-09-28_21-58-51_1.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone-14_2_1.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone_14_blue_pdp_image_position-1b_blue_color_vn.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/iphone_14_blue_pdp_image_position-2_design_vn.png'
      ],
      attributes: [
        { key: 'screen_size', value: '6.1 inch Super Retina XDR' },
        { key: 'storage', value: '128GB' },
        { key: 'color', value: 'Midnight / Blue' },
        { key: 'chipset', value: 'Apple A15 Bionic' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Midnight', 'Blue'] }],
      skus: [
        {
          _id: oid(),
          sku: 'IP14-128GB-MID',
          price: 17990000,
          salePrice: 16490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/p/h/photo_2022-09-28_21-58-57_2.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Midnight' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'IP14-128GB-BLU',
          price: 17990000,
          salePrice: 16490000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/p/h/photo_2022-09-28_21-58-51_1.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Blue' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Laptop Gaming Acer Nitro V 15 Core i5-13420H / RTX 4050 6GB',
      slug: 'laptop-gaming-acer-nitro-v-rtx4050',
      brand: 'Acer',
      categoryId: catLaptopGaming._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Laptop gaming quốc dân trang bị RTX 4050 6GB hỗ trợ DLSS 3, màn hình 144Hz và hệ thống tản nhiệt 2 quạt mát mẻ.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_25__1_12.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_31__1_7.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_30__1_9.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_29__2_10.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_28__1_10.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i5-13420H' },
        { key: 'ram', value: '16GB' },
        { key: 'vga', value: 'RTX 4050' },
        { key: 'refresh_rate', value: '144Hz' },
        { key: 'screen_size', value: '15.6 inch FHD' },
        { key: 'storage', value: '512GB SSD' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'ACER-NITROV-I5-4050',
          price: 21490000,
          salePrice: 18990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_25__1_12.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 20 – 30 TRIỆU (+3 SP)
    // =========================================================================
    {
      name: 'Apple iPad Air M2 13 inch Wi-Fi 128GB Chính Hãng VN/A',
      slug: 'ipad-air-m2-13-wifi-128gb',
      brand: 'Apple',
      categoryId: catTablet._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Màn hình lớn 13 inch lần đầu có trên dòng Air, chip Apple M2 siêu mạnh, hỗ trợ Apple Pencil Pro và Magic Keyboard.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-11-inch_1__6.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-11-inch_3__8.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-13-inch.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-13-inch_2_.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-13-inch_3_.jpg'
      ],
      attributes: [
        { key: 'screen_size', value: '13 inch Liquid Retina' },
        { key: 'storage', value: '128GB' },
        { key: 'chipset', value: 'Apple M2' },
        { key: 'connectivity', value: 'Wi-Fi 6E' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Space Gray', 'Starlight'] }],
      skus: [
        {
          _id: oid(),
          sku: 'IPAD-AIRM2-13-GRY',
          price: 23490000,
          salePrice: 21990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-11-inch_1__6.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Space Gray' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'IPAD-AIRM2-13-STL',
          price: 23490000,
          salePrice: 21990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/i/p/ipad-air-6-m2-11-inch_3__8.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Starlight' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Apple MacBook Air 13 inch M2 16GB/256GB Chính Hãng VN/A',
      slug: 'macbook-air-13-m2-16gb-256gb',
      brand: 'Apple',
      categoryId: catLaptopOffice._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Phiên bản nâng cấp mặc định 16GB RAM, thiết kế siêu mỏng 1.24kg, màn hình Liquid Retina sắc nét và pin 18 giờ.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/macbook_air_m2_1_2.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/macbook_air_m2_3_2.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/v/n/vn0d33_1_1.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/v/n/vnb70f_1_1.jpg',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/v/n/vn_mac_1_3.jpg'
      ],
      attributes: [
        { key: 'cpu', value: 'Apple M2 8-Core' },
        { key: 'ram', value: '16GB' },
        { key: 'screen_size', value: '13.6 inch Liquid Retina' },
        { key: 'storage', value: '256GB SSD' },
        { key: 'weight', value: '1.24 kg' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Midnight', 'Starlight'] }],
      skus: [
        {
          _id: oid(),
          sku: 'MBA-M2-16-256-MID',
          price: 24990000,
          salePrice: 22990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/macbook_air_m2_1_2.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Midnight' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'MBA-M2-16-256-STL',
          price: 24990000,
          salePrice: 22990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/m/a/macbook_air_m2_3_2.jpg'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Starlight' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Laptop Gaming Lenovo LOQ 15 Core i7-13650HX / RTX 4060 8GB',
      slug: 'laptop-gaming-lenovo-loq-15-rtx4060',
      brand: 'Lenovo',
      categoryId: catLaptopGaming._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Hiệu năng gaming và đồ họa 3D mạnh mẽ với Core i7 HX, RTX 4060 8GB TGP 115W và màn hình 100% sRGB 144Hz.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_1__2_23.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_5_15.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_6__112.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_3__2_18.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_5__3_11.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i7-13650HX' },
        { key: 'ram', value: '16GB' },
        { key: 'vga', value: 'RTX 4060' },
        { key: 'refresh_rate', value: '144Hz' },
        { key: 'screen_size', value: '15.6 inch FHD 100% sRGB' },
        { key: 'storage', value: '512GB SSD' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'LENOVO-LOQ15-I7-4060',
          price: 28990000,
          salePrice: 25990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/t/e/text_ng_n_1__2_23.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC 30 – 40 TRIỆU (+2 SP)
    // =========================================================================
    {
      name: 'Samsung Galaxy S25+ 5G 12GB/512GB Chính Hãng (Galaxy AI)',
      slug: 'samsung-galaxy-s25-plus-512gb',
      brand: 'Samsung',
      categoryId: catAndroid._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Vi xử lý Snapdragon 8 Elite for Galaxy, màn hình QHD+ 120Hz 6.7 inch, bộ nhớ 512GB và trọn bộ tính năng Galaxy AI.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-samsung-galaxy-s25-plus_6.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-samsung-galaxy-s25-plus_3__2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung_galaxy_s25_plus_-_1.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung_galaxy_s25_plus_-_2.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/s/a/samsung_galaxy_s25_plus_-_4.png'
      ],
      attributes: [
        { key: 'screen_size', value: '6.7 inch Dynamic AMOLED 2X' },
        { key: 'storage', value: '512GB' },
        { key: 'ram', value: '12GB' },
        { key: 'chipset', value: 'Snapdragon 8 Elite' },
        { key: 'camera', value: '50MP ProVisual AI' }
      ],
      options: [{ name: 'Màu sắc', displayType: 'color_picker', values: ['Navy', 'Silver Shadow'] }],
      skus: [
        {
          _id: oid(),
          sku: 'SS-S25P-512-NVY',
          price: 33990000,
          salePrice: 31990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-samsung-galaxy-s25-plus_6.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Navy' }],
          isDefault: true,
          isActive: true
        },
        {
          _id: oid(),
          sku: 'SS-S25P-512-SLV',
          price: 33990000,
          salePrice: 31990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/d/i/dien-thoai-samsung-galaxy-s25-plus_3__2.png'],
          optionValues: [{ optionName: 'Màu sắc', value: 'Silver Shadow' }],
          isActive: true
        }
      ]
    },
    {
      name: 'Laptop Gaming MSI Katana 15 Core i7-14650HX / RTX 4070 8GB',
      slug: 'laptop-gaming-msi-katana-15-rtx4070',
      brand: 'MSI',
      categoryId: catLaptopGaming._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Sức mạnh đồ họa RTX 4070 8GB kết hợp RAM 32GB DDR5, SSD 1TB và màn hình QHD 165Hz chuẩn màu cho game thủ & creator.',
      images: [
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99_5_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99_2_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99_1_.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99.png',
        'https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99_3_.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i7-14650HX' },
        { key: 'ram', value: '32GB' },
        { key: 'vga', value: 'RTX 4070' },
        { key: 'refresh_rate', value: '165Hz' },
        { key: 'screen_size', value: '15.6 inch QHD' },
        { key: 'storage', value: '1TB SSD' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'MSI-KATANA15-4070-32',
          price: 37990000,
          salePrice: 34990000,
          images: ['https://cdn2.cellphones.com.vn/x/media/catalog/product/l/a/lap-msi-b13vgk-1211vn-i7-13620h-dn-99_5_.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    },

    // =========================================================================
    // PHÂN KHÚC TRÊN 40 TRIỆU (+1 SP WORKSTATION CAO CẤP)
    // =========================================================================
    {
      name: 'Laptop Workstation Dell Precision 5680 Core i9 / 32GB / RTX 2000 Ada',
      slug: 'laptop-dell-precision-5680-rtx2000',
      brand: 'Dell',
      categoryId: catLaptopOffice._id,
      isSerialManaged: true,
      isActive: true,
      description: 'Máy trạm di động cao cấp khung nhôm CNC, màn hình 16 inch OLED 4K cảm ứng, card đồ họa chuyên dụng NVIDIA RTX 2000 Ada cho kỹ sư CAD/AI.',
      images: [
        'https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_3.png',
        'https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_1.png',
        'https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_2.png',
        'https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_4.png',
        'https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_5.png'
      ],
      attributes: [
        { key: 'cpu', value: 'Intel Core i9-13900H' },
        { key: 'ram', value: '32GB' },
        { key: 'screen_size', value: '16 inch OLED 4K' },
        { key: 'storage', value: '1TB SSD' },
        { key: 'weight', value: '1.91 kg' }
      ],
      options: [],
      skus: [
        {
          _id: oid(),
          sku: 'DELL-PREC5680-I9-32',
          price: 62990000,
          salePrice: 58990000,
          images: ['https://laptops.vn/wp-content/uploads/2024/06/dell-precision-5680_3.png'],
          optionValues: [],
          isDefault: true,
          isActive: true
        }
      ]
    }
  ];
}

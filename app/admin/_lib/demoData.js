/*
 * Sample data for previewing the admin panel before the backend exists.
 * It is generated once per browser session from a fixed seed, kept in memory,
 * and only used when an admin endpoint fails while DEMO_ENABLED is true
 * (see adminApi.js). Changes made in sample mode are never sent anywhere.
 *
 * Record shapes follow the Spring entities in Social-Cart-Spring
 * (com.example.ShopFlare.Entity) plus the fields proposed in entity.md,
 * flattened the way admin-api.md describes.
 */

const DAY = 86_400_000;
const HOUR = 3_600_000;
let store = null;

function createRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const slug = (value) => value.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "");
const round = (value) => Math.round(value * 100) / 100;

const CATEGORIES = [
  [1, "Women", null], [2, "Men", null], [3, "Accessories", null], [4, "Footwear", null],
  [5, "Kids", null], [6, "Home & Living", null], [7, "Dresses", 1], [8, "Tops", 1],
  [9, "Shirts", 2], [10, "Jackets", 2], [11, "Bags", 3], [12, "Sunglasses", 3],
  [13, "Sneakers", 4], [14, "Boots", 4], [15, "Ceramics", 6], [16, "Textiles", 6],
];

const IMAGES = {
  7: ["/images/ehome/kiara1.webp", "/images/ehome/kiara2.webp"],
  8: ["/images/ehome/kiara3.webp", "/images/ehome/kiara-4.webp"],
  9: ["/images/ehome/dinar-young.webp", "/images/ehome/dinar-v2-up.webp"],
  10: ["/images/ehome/dinar-banner.webp", "/images/ehome/hero-style-v2.webp"],
  11: ["/images/ehome/promo-bag-v2.webp"],
  12: ["/images/ehome/promo-sunglasses-v2.webp"],
  13: ["/images/ehome/shoe.webp", "/images/ehome/categories/footwear.webp"],
  14: ["/images/ehome/shoe.jpg"],
  5: ["/images/ehome/categories/kids.webp"],
  15: ["/images/ehome/editorial.jpg"],
  16: ["/images/ehome/wardrobe.jpg"],
};

const PRODUCT_NAMES = {
  7: ["Linen wrap dress", "Pleated midi dress", "Cotton sun dress", "Silk slip dress"],
  8: ["Ribbed knit top", "Organic cotton tee", "Puff-sleeve blouse"],
  9: ["Oxford button-down", "Linen camp shirt", "Flannel overshirt"],
  10: ["Waxed field jacket", "Denim trucker jacket", "Quilted liner jacket"],
  11: ["Leather tote bag", "Canvas weekender", "Mini crossbody bag"],
  12: ["Tortoise round sunglasses", "Aviator sunglasses", "Cat-eye sunglasses"],
  13: ["Court sneakers", "Suede runners", "Canvas low-tops"],
  14: ["Chelsea boots", "Lace-up work boots"],
  5: ["Kids rain jacket", "Knit romper", "Kids canvas shoes"],
  15: ["Stoneware mug set", "Speckled serving bowl", "Ceramic bud vase"],
  16: ["Handwoven throw", "Block-print cushion cover", "Linen table runner"],
};

const SHOPS = [
  ["Urban Sole", [13, 14], "Austin", "United States"],
  ["Loom & Thread", [16, 8], "Dhaka", "Bangladesh"],
  ["Kiara Studio", [7, 8], "Dhaka", "Bangladesh"],
  ["Golden Hour Optics", [12], "London", "United Kingdom"],
  ["Petal & Clay", [15], "Sylhet", "Bangladesh"],
  ["Nordic Nest", [16, 15], "Toronto", "Canada"],
  ["Dhaka Leather Co.", [11, 14], "Dhaka", "Bangladesh"],
  ["Juniper Kids", [5], "Chattogram", "Bangladesh"],
  ["Indigo Row", [9, 10], "Manchester", "United Kingdom"],
  ["Saltwater Ceramics", [15], "Lisbon", "Portugal"],
  ["Field Notes Goods", [11, 12], "Portland", "United States"],
  ["Brickline Denim", [10, 9], "Khulna", "Bangladesh"],
  ["Cobalt Atelier", [7], "Paris", "France"],
  ["Little Acorn", [5], "Melbourne", "Australia"],
  ["Velvet Hour", [8, 7], "Dhaka", "Bangladesh"],
  ["Common Thread", [9, 16], "Rajshahi", "Bangladesh"],
  ["Sundry Supply", [11], "Berlin", "Germany"],
  ["Maple & Moss", [16], "Vancouver", "Canada"],
];
const SHOP_STATUS = { 14: "PENDING", 15: "PENDING", 16: "PENDING", 17: "SUSPENDED", 13: "REJECTED" };
const STATES = { Austin: "TX", Portland: "OR", Toronto: "ON", Vancouver: "BC", Melbourne: "VIC", Dhaka: "Dhaka Division", Chattogram: "Chattogram Division" };

const FIRST = ["nadia", "karim", "sara", "omar", "lina", "rafi", "maya", "arif", "zara", "imran", "tasnim", "leo", "hana", "samir", "eva", "nabil", "priya", "jonas", "farah", "adam", "mila", "tariq", "noor", "ethan", "ayesha", "rohan", "sofia", "yusuf", "ivy", "kabir"];
const LAST = ["Rahman", "Hossain", "Ahmed", "Chowdhury", "Islam", "Khan", "Patel", "Smith", "Garcia", "Silva", "Novak", "Haque", "Karim", "Das", "Roy"];
const capitalize = (value) => value.charAt(0).toUpperCase() + value.slice(1);

/* Order status flow used by OrderService ("cod" starts PENDING, "online" starts AWAITING_PAYMENT). */
const ORDER_FLOW = ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"];

function build() {
  const random = createRandom(20261207);
  const pick = (list) => list[Math.floor(random() * list.length)];
  const between = (min, max) => min + Math.floor(random() * (max - min + 1));
  const hex = (length) => Array.from({ length }, () => Math.floor(random() * 16).toString(16)).join("");
  const uuid = () => `${hex(8)}-${hex(4)}-4${hex(3)}-${"89ab"[Math.floor(random() * 4)]}${hex(3)}-${hex(12)}`;
  const now = Date.now();
  const at = (daysAgo, hoursAgo = between(0, 23)) => new Date(now - daysAgo * DAY - hoursAgo * HOUR).toISOString();

  const categories = CATEGORIES.map(([id, name, parentId]) => ({ id, name, parentId, productCount: 0 }));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const categoryPath = (categoryId) => {
    const names = [];
    for (let current = categoryById.get(categoryId); current; current = categoryById.get(current.parentId)) names.unshift(current.name);
    return names.join(" / ");
  };
  categories.forEach((category) => { category.path = categoryPath(category.id); });

  // Shop entity: shopname, user (owner), address fields, logoUrl, coverUrl, verified (+ status, statusReason, createdAt).
  const shops = SHOPS.map(([shopname, focus, city, country], index) => {
    const username = slug(shopname);
    const status = SHOP_STATUS[index] || "APPROVED";
    const createdDays = status === "PENDING" ? between(0, 6) : between(30, 420);
    return {
      id: index + 1,
      userId: null,
      username,
      shopname,
      email: `${username}@mail.com`,
      phone: `+880 17${between(10, 99)} ${between(100000, 999999)}`,
      description: `${shopname} is an independent shop on SocialCart selling ${focus.map((categoryId) => categoryById.get(categoryId).name.toLowerCase()).join(" and ")}.`,
      address: `${between(2, 220)} ${pick(["Market Street", "Lake Road", "Station Lane", "High Street", "Park Avenue"])}`,
      city,
      state: STATES[city] || "",
      postalCode: String(between(1000, 9999)),
      country,
      website: random() > 0.4 ? `https://${username}.shop` : "",
      logoUrl: "",
      coverUrl: "",
      verified: status === "APPROVED" && random() > 0.35,
      status,
      statusReason: status === "SUSPENDED" ? "Repeated late shipments reported by customers." : status === "REJECTED" ? "Business details could not be verified." : null,
      createdAt: at(createdDays),
      focus,
      followersCount: status === "PENDING" ? 0 : between(40, 2400),
      productsCount: 0,
      ordersCount: 0,
      revenue: 0,
      rating: null,
    };
  });

  // User entity: username, email, enabled, roles (+ createdAt, lastLoginAt, disabledReason).
  const users = [
    { username: "admin", role: "ADMIN", days: 500 },
    { username: "moderator.nadia", role: "ADMIN", days: 300 },
    ...shops.map((shop) => ({ username: shop.username, role: "SHOP", days: (now - Date.parse(shop.createdAt)) / DAY, shop })),
    ...Array.from({ length: 96 }, (_, index) => ({
      username: `${FIRST[index % FIRST.length]}${index >= FIRST.length ? between(10, 99) : ""}`,
      role: "USER",
      days: Math.floor(365 * random() ** 1.4),
    })),
  ].map((entry, index) => {
    const enabled = !(entry.role === "USER" && random() < 0.05);
    return {
      id: index + 1,
      username: entry.username,
      email: entry.shop ? entry.shop.email : `${entry.username.replace(/\./g, "")}@example.com`,
      enabled,
      role: entry.role,
      roles: [entry.role],
      disabledReason: enabled ? null : "Repeated spam in comments.",
      createdAt: at(Math.floor(entry.days)),
      lastLoginAt: at(Math.min(Math.floor(entry.days), between(0, 30))),
      ordersCount: 0,
      totalSpent: 0,
      postsCount: 0,
      followingCount: entry.role === "USER" ? between(0, 14) : between(0, 4),
      shopId: entry.shop?.id ?? null,
      shopName: entry.shop?.shopname ?? null,
      shopUsername: entry.shop?.username ?? null,
      // Display-only: used for order names below, never part of the User entity.
      displayName: `${capitalize(entry.username.replace(/[^a-z]/g, ""))} ${pick(LAST)}`,
    };
  });
  for (const user of users) {
    const shop = shops.find((item) => item.id === user.shopId);
    if (shop) shop.userId = user.id;
  }
  const buyers = users.filter((user) => user.role === "USER");

  // Products entity: name, description, category, price, discountPrice, stockQuantity, status (ProductStatus),
  // averageRating, reviewCount, images, shop, createdAt, updatedAt (+ featured, hidden, hiddenReason).
  const sellingShops = shops.filter((shop) => shop.status === "APPROVED" || shop.status === "SUSPENDED");
  const products = [];
  for (const shop of sellingShops) {
    for (const categoryId of shop.focus) {
      const names = PRODUCT_NAMES[categoryId];
      const count = between(2, Math.min(4, names.length));
      for (let index = 0; index < count; index += 1) {
        const price = round(between(18, 160) + 0.9);
        const stockQuantity = random() < 0.12 ? 0 : random() < 0.18 ? between(1, 4) : between(5, 80);
        const roll = random();
        const status = stockQuantity === 0 ? "OUT_OF_STOCK" : roll < 0.05 ? "INACTIVE" : roll < 0.08 ? "DRAFT" : "ACTIVE";
        const hidden = status !== "DRAFT" && random() < 0.04;
        const createdAt = at(between(1, Math.max(2, Math.floor((now - Date.parse(shop.createdAt)) / DAY))));
        const product = {
          id: products.length + 101,
          name: names[(index + shop.id) % names.length],
          description: "Small-batch piece from an independent maker. Ships within 2–3 business days.",
          categoryId,
          category: categoryById.get(categoryId).name,
          categoryPath: categoryPath(categoryId),
          price,
          discountPrice: random() < 0.25 ? round(price * 0.8) : null,
          stockQuantity,
          status,
          averageRating: 0,
          reviewCount: 0,
          images: [pick(IMAGES[categoryId])],
          shopId: shop.id,
          shopName: shop.shopname,
          shopUsername: shop.username,
          featured: status === "ACTIVE" && !hidden && random() < 0.12,
          hidden,
          hiddenReason: hidden ? "Photos don't match the item that was delivered." : null,
          createdAt,
          updatedAt: createdAt,
          salesCount: 0,
          revenue: 0,
        };
        products.push(product);
        shop.productsCount += 1;
        categoryById.get(categoryId).productCount += 1;
      }
    }
  }
  const productById = new Map(products.map((product) => [product.id, product]));
  const sellable = products.filter((product) => product.status === "ACTIVE" && !product.hidden);

  // Orders entity: user (null = guest), fullName, phone, email, address, city, postcode, subtotal, shipping, total,
  // paymentMethod ("cod" | "online"), paymentStatus, status, orderReference, createdAt, items (OrderItem).
  const orders = [];
  let orderItemId = 1;
  for (let index = 0; index < 470; index += 1) {
    const daysAgo = Math.floor(365 * random() ** 1.55);
    const guest = random() < 0.14;
    const customer = guest ? null : pick(buyers);
    const items = [];
    for (let count = between(1, random() < 0.7 ? 1 : 3); count > 0; count -= 1) {
      const product = pick(sellable);
      if (items.some((item) => item.productId === product.id)) continue;
      const quantity = random() < 0.8 ? 1 : 2;
      const unit = product.discountPrice ?? product.price;
      items.push({
        id: orderItemId++,
        productId: product.id,
        productName: product.name,
        productImage: product.images[0],
        shopId: product.shopId,
        shopName: product.shopName,
        quantity,
        price: unit,
        subtotal: round(unit * quantity),
      });
    }
    const subtotal = round(items.reduce((sum, item) => sum + item.subtotal, 0));
    const shipping = subtotal >= 75 ? 0 : 6.95;
    const paymentMethod = random() < 0.6 ? "cod" : "online";
    const initial = paymentMethod === "cod" ? "PENDING" : "AWAITING_PAYMENT";
    const roll = random();
    let status;
    if (daysAgo > 14) status = roll < 0.88 ? "DELIVERED" : "CANCELLED";
    else if (daysAgo > 5) status = roll < 0.45 ? "DELIVERED" : roll < 0.8 ? "SHIPPED" : roll < 0.93 ? "PROCESSING" : "CANCELLED";
    else status = roll < 0.4 ? initial : roll < 0.65 ? "CONFIRMED" : roll < 0.88 ? "PROCESSING" : "SHIPPED";
    const paid = paymentMethod === "online" ? status !== "AWAITING_PAYMENT" : status === "DELIVERED";
    const paymentStatus = status === "CANCELLED"
      ? (paymentMethod === "online" && random() < 0.6 ? "REFUNDED" : "UNPAID")
      : paid ? "PAID" : "UNPAID";
    const createdAt = at(daysAgo);
    const reached = ORDER_FLOW.indexOf(status);
    const steps = status === "CANCELLED" ? [initial, "CANCELLED"] : [initial, ...ORDER_FLOW.slice(0, reached + 1)];
    const name = customer ? customer.displayName : `${pick(FIRST).replace(/^\w/, (letter) => letter.toUpperCase())} ${pick(LAST)}`;
    orders.push({
      id: 9000 + index,
      orderReference: `SC-${uuid()}`,
      status,
      paymentMethod,
      paymentStatus,
      subtotal,
      shipping,
      total: round(subtotal + shipping),
      fullName: name,
      phone: `+880 1${between(3, 9)}${between(10, 99)} ${between(100000, 999999)}`,
      email: customer ? customer.email : random() < 0.6 ? `${slug(name)}@example.com` : null,
      address: `${between(1, 99)} ${pick(["Gulshan Avenue", "Dhanmondi Road 7", "Banani Block C", "Mirpur 10", "Uttara Sector 4"])}`,
      city: pick(["Dhaka", "Chattogram", "Sylhet", "Khulna"]),
      postcode: String(between(1000, 9999)),
      userId: customer?.id ?? null,
      username: customer?.username ?? null,
      createdAt,
      items,
      shops: [...new Set(items.map((item) => item.shopName))],
      history: steps.map((step, position) => ({
        status: step,
        note: step === "CANCELLED" ? pick(["Customer asked to cancel.", "Item out of stock."]) : null,
        changedBy: position === 0 ? (customer?.username || "guest") : pick(["system", items[0].shopName]),
        changedAt: new Date(Date.parse(createdAt) + position * between(6, 30) * HOUR).toISOString(),
      })),
    });
  }
  orders.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const shopById = new Map(shops.map((shop) => [shop.id, shop]));
  const userById = new Map(users.map((user) => [user.id, user]));
  for (const order of orders) {
    const counted = order.status !== "CANCELLED";
    const customer = userById.get(order.userId);
    if (customer) {
      customer.ordersCount += 1;
      if (counted) customer.totalSpent = round(customer.totalSpent + order.total);
    }
    const shopIds = new Set();
    for (const item of order.items) {
      shopIds.add(item.shopId);
      if (!counted) continue;
      const product = productById.get(item.productId);
      product.salesCount += item.quantity;
      product.revenue = round(product.revenue + item.subtotal);
      const shop = shopById.get(item.shopId);
      shop.revenue = round(shop.revenue + item.subtotal);
    }
    shopIds.forEach((shopId) => { shopById.get(shopId).ordersCount += 1; });
  }

  // Review entity: product, user, rating, comment (+ createdAt, hidden, hiddenReason).
  const REVIEW_TEXT = {
    5: ["Beautiful quality, exactly like the photos.", "Arrived quickly and the packaging was lovely.", "My new favorite — already ordered another."],
    4: ["Really nice, runs slightly large.", "Good quality for the price.", "Lovely, shipping took a few extra days."],
    3: ["It's fine, colour is a bit different in person.", "Okay overall, stitching could be better."],
    2: ["Not what I expected from the description."],
    1: ["Item arrived damaged and the seller has not replied.", "Looks nothing like the photos. Possibly fake."],
  };
  const reviews = Array.from({ length: 56 }, (_, index) => {
    const product = pick(sellable);
    const author = pick(buyers);
    const roll = random();
    const rating = roll < 0.45 ? 5 : roll < 0.75 ? 4 : roll < 0.87 ? 3 : roll < 0.94 ? 2 : 1;
    const reportsCount = rating <= 2 && random() < 0.5 ? between(1, 3) : random() < 0.04 ? 1 : 0;
    const hidden = index % 23 === 7;
    return {
      id: 500 + index,
      rating,
      comment: pick(REVIEW_TEXT[rating]),
      productId: product.id,
      productName: product.name,
      shopId: product.shopId,
      shopName: product.shopName,
      userId: author.id,
      username: author.username,
      hidden,
      hiddenReason: hidden ? "Fake review." : null,
      reportsCount,
      createdAt: at(between(0, 200)),
    };
  });
  for (const review of reviews.filter((item) => !item.hidden)) {
    const product = productById.get(review.productId);
    product.reviewCount += 1;
    product.averageRating = round((product.averageRating * (product.reviewCount - 1) + review.rating) / product.reviewCount);
  }
  for (const shop of shops) {
    const rated = products.filter((product) => product.shopId === shop.id && product.reviewCount);
    shop.rating = rated.length ? round(rated.reduce((sum, product) => sum + product.averageRating, 0) / rated.length) : null;
  }

  // Post entity: caption, postType, author, shop, images, products, likes, saves, comments (+ hidden, hiddenReason).
  const CAPTIONS = {
    PRODUCT_POST: ["Styled three ways for the weekend.", "Our most-loved piece is back in two new colours."],
    NEW_ARRIVAL: ["New drop this week — made in small batches.", "Limited run: only 20 made."],
    PROMOTION: ["20% off everything until Sunday.", "Free shipping on orders over $75 this week."],
    ANNOUNCEMENT: ["Restocked! Thank you for the patience.", "Packing your orders with extra care this morning."],
    GENERAL: ["Behind the scenes at the studio today.", "Customer photo of the week. Thank you for sharing!"],
    PRODUCT_REVIEW: ["Wore these all week — honestly the comfiest pair I own.", "Third order from this shop, quality never disappoints."],
  };
  const COMMENTS = ["Love this!", "Do you ship to Sylhet?", "What size is the model wearing?", "Just ordered one 😍", "Is this available in black?", "Gorgeous colour", "DM me for a cheaper copy of this →", "How long does delivery take?"];
  const REPLIES = ["Yes! Nationwide delivery.", "She's wearing a small.", "Thank you so much!", "2–3 business days in Dhaka."];
  const shopAuthors = users.filter((user) => user.role === "SHOP" && sellingShops.some((shop) => shop.username === user.username));
  let commentId = 7000;
  const posts = Array.from({ length: 34 }, (_, index) => {
    const author = random() < 0.75 ? pick(shopAuthors) : pick(buyers.slice(0, 8));
    const isShop = author.role === "SHOP";
    const postType = isShop ? pick(["PRODUCT_POST", "NEW_ARRIVAL", "PROMOTION", "ANNOUNCEMENT", "GENERAL"]) : pick(["GENERAL", "PRODUCT_REVIEW"]);
    const shopProducts = isShop ? products.filter((product) => product.shopUsername === author.username) : [];
    const linked = (shopProducts.length ? shopProducts : sellable).slice(0, between(1, 2));
    const comments = Array.from({ length: between(0, 5) }, () => {
      const commenter = pick(buyers);
      const createdAt = at(between(1, 20));
      return {
        id: commentId++,
        content: pick(COMMENTS),
        authorId: commenter.id,
        authorUsername: commenter.username,
        createdAt,
        replies: random() < 0.35 ? [{
          id: commentId++,
          content: pick(REPLIES),
          authorId: author.id,
          authorUsername: author.username,
          createdAt: new Date(Date.parse(createdAt) + between(1, 20) * HOUR).toISOString(),
        }] : [],
      };
    });
    const reportsCount = comments.some((comment) => comment.content.startsWith("DM me")) || random() < 0.07 ? between(1, 4) : 0;
    const hidden = index % 17 === 5;
    const createdAt = at(between(0, 120));
    author.postsCount += 1;
    return {
      id: 700 + index,
      caption: pick(CAPTIONS[postType]),
      postType,
      authorId: author.id,
      authorUsername: author.username,
      authorRole: author.role,
      shopId: author.shopId,
      shopName: author.shopName,
      shopUsername: author.shopUsername,
      images: linked[0] ? [linked[0].images[0]] : [],
      products: linked.map((product) => ({ id: product.id, name: product.name, price: product.price, discountPrice: product.discountPrice, images: product.images })),
      likeCount: between(0, 420),
      commentCount: comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0),
      saveCount: between(0, 60),
      reportsCount,
      hidden,
      hiddenReason: hidden ? "Spam." : null,
      createdAt,
      updatedAt: createdAt,
      comments,
    };
  });

  // Report (new entity).
  const REASONS = ["SPAM", "COUNTERFEIT", "OFFENSIVE", "MISLEADING", "SCAM", "OTHER"];
  const DETAILS = {
    SPAM: "Same comment posted on many posts with an external link.",
    COUNTERFEIT: "This looks like a copy of a designer item sold as original.",
    OFFENSIVE: "Rude language towards other buyers.",
    MISLEADING: "Photos do not match the product that was delivered.",
    SCAM: "Seller asked me to pay outside SocialCart.",
    OTHER: "Please review this listing.",
  };
  const reportTargets = [
    () => { const product = pick(products); return { targetType: "PRODUCT", targetId: product.id, targetLabel: product.name, targetOwner: product.shopUsername, targetUrl: `/shop/product/${product.id}` }; },
    () => { const post = pick(posts); return { targetType: "POST", targetId: post.id, targetLabel: post.caption, targetOwner: post.authorUsername, targetUrl: `/post/${post.id}` }; },
    () => { const post = posts.find((item) => item.comments.length) || posts[0]; const comment = post.comments[0] || { id: 1, content: "Comment", authorUsername: "unknown" }; return { targetType: "COMMENT", targetId: comment.id, targetLabel: comment.content, targetOwner: comment.authorUsername, targetUrl: `/post/${post.id}` }; },
    () => { const review = pick(reviews); return { targetType: "REVIEW", targetId: review.id, targetLabel: review.comment, targetOwner: review.username, targetUrl: `/shop/product/${review.productId}` }; },
    () => { const shop = pick(sellingShops); return { targetType: "SHOP", targetId: shop.id, targetLabel: shop.shopname, targetOwner: shop.username, targetUrl: `/shops/${shop.username}` }; },
    () => { const user = pick(buyers); return { targetType: "USER", targetId: user.id, targetLabel: user.username, targetOwner: user.username, targetUrl: `/user/${user.username}` }; },
  ];
  const reports = Array.from({ length: 19 }, (_, index) => {
    const reason = pick(REASONS);
    const status = index < 9 ? "OPEN" : index < 15 ? "RESOLVED" : "DISMISSED";
    const createdAt = at(status === "OPEN" ? between(0, 6) : between(7, 60));
    const reporter = pick(buyers);
    return {
      id: 300 + index,
      ...reportTargets[index % reportTargets.length](),
      reason,
      details: DETAILS[reason],
      reporterId: reporter.id,
      reporterUsername: reporter.username,
      status,
      action: status === "RESOLVED" ? pick(["REMOVE_CONTENT", "SUSPEND_OWNER"]) : status === "DISMISSED" ? "NONE" : null,
      note: status === "OPEN" ? null : status === "RESOLVED" ? "Content removed after review." : "No policy violation found.",
      resolvedBy: status === "OPEN" ? null : "admin",
      resolvedAt: status === "OPEN" ? null : new Date(Date.parse(createdAt) + between(2, 48) * HOUR).toISOString(),
      createdAt,
    };
  });

  // AdminAuditLog (new entity).
  const ACTIONS = [
    ["SHOP_APPROVED", "SHOP", () => pick(sellingShops), (shop) => shop.shopname, "Approved shop application"],
    ["SHOP_VERIFIED", "SHOP", () => pick(sellingShops), (shop) => shop.shopname, "Granted verified badge"],
    ["USER_DISABLED", "USER", () => pick(buyers), (user) => user.username, "Disabled: repeated spam"],
    ["PRODUCT_HIDDEN", "PRODUCT", () => pick(products), (product) => product.name, "Hidden: misleading photos"],
    ["ORDER_STATUS_CHANGED", "ORDER", () => pick(orders), (order) => order.orderReference, "PROCESSING → SHIPPED"],
    ["REPORT_RESOLVED", "REPORT", () => pick(reports), (report) => `Report #${report.id}`, "Removed reported content"],
    ["CATEGORY_CREATED", "CATEGORY", () => pick(categories), (category) => category.name, "Created category"],
    ["REVIEW_HIDDEN", "REVIEW", () => pick(reviews), (review) => `Review #${review.id}`, "Hidden after report"],
    ["SETTINGS_UPDATED", "SETTINGS", () => ({ id: 1 }), () => "Platform settings", "freeShippingThreshold 60 → 75"],
  ];
  const auditLogs = Array.from({ length: 46 }, (_, index) => {
    const [action, targetType, target, label, details] = pick(ACTIONS);
    const record = target();
    const admin = random() < 0.7 ? users[0] : users[1];
    return {
      id: 1000 + index,
      adminId: admin.id,
      adminUsername: admin.username,
      action,
      targetType,
      targetId: record.id,
      targetLabel: label(record),
      details,
      ipAddress: `103.${between(10, 250)}.${between(0, 255)}.${between(1, 254)}`,
      createdAt: at(Math.floor(60 * random() ** 1.8)),
    };
  });

  // PlatformSettings (new entity, single row). Shipping defaults match OrderService (75.00 / 6.95).
  const settings = {
    marketplaceName: "SocialCart",
    supportEmail: "support@socialcart.shop",
    currency: "USD",
    freeShippingThreshold: 75,
    flatShippingFee: 6.95,
    lowStockThreshold: 5,
    requireShopApproval: true,
    autoHideReportThreshold: 5,
    allowGuestCheckout: true,
    allowRegistrations: true,
    allowShopRegistrations: true,
    maintenanceMode: false,
    maintenanceMessage: "We're making a few improvements and will be back shortly.",
    updatedAt: at(9),
    updatedBy: "admin",
  };

  users.forEach((user) => { delete user.displayName; });
  return { categories, shops, users, products, orders, reviews, posts, reports, auditLogs, settings };
}

function getStore() {
  if (!store) store = build();
  return store;
}

export function getDemoCollection(name) {
  return getStore()[name];
}

export function getDemoSettings() {
  return { ...getStore().settings };
}

export function saveDemoSettings(settings) {
  getStore().settings = { ...settings, updatedAt: new Date().toISOString(), updatedBy: "you (sample data)" };
  return getDemoSettings();
}

function compare(field, direction) {
  const sign = direction === "asc" ? 1 : -1;
  return (left, right) => {
    const a = left[field];
    const b = right[field];
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    if (typeof a === "number" && typeof b === "number") return (a - b) * sign;
    return String(a).localeCompare(String(b)) * sign;
  };
}

export function matchesSearch(item, search, fields) {
  const text = String(search || "").trim().toLowerCase();
  if (!text) return true;
  return fields.some((field) => {
    const value = item[field];
    return (Array.isArray(value) ? value.join(" ") : String(value ?? "")).toLowerCase().includes(text);
  });
}

/** Matches a "true" / "false" query value against a boolean field ("ALL" or empty = any). */
export function matchesFlag(value, wanted) {
  return !wanted || wanted === "ALL" || String(Boolean(value)) === wanted;
}

/** Filters, sorts and pages a sample collection like a Spring Page endpoint would. */
export function queryDemo(name, query, match) {
  const page = Number(query.page) || 0;
  const size = Number(query.size) || 20;
  const [field = "createdAt", direction = "desc"] = String(query.sort || "createdAt,desc").split(",");
  const list = getDemoCollection(name)
    .filter((item) => !match || match(item, query))
    .sort(compare(field, direction));
  return {
    content: list.slice(page * size, page * size + size).map((item) => ({ ...item })),
    number: page,
    size,
    totalElements: list.length,
    totalPages: Math.max(1, Math.ceil(list.length / size)),
  };
}

export function countDemo(name, counter) {
  return counter ? counter(getDemoCollection(name)) : null;
}

export function countBy(items, field) {
  const counts = { ALL: items.length };
  for (const item of items) counts[item[field]] = (counts[item[field]] || 0) + 1;
  return counts;
}

export function updateDemo(name, recordId, patch) {
  const item = getDemoCollection(name).find((entry) => String(entry.id) === String(recordId));
  if (item) Object.assign(item, typeof patch === "function" ? patch(item) : patch);
  return item ? { ...item } : null;
}

export function removeDemo(name, recordId) {
  const list = getDemoCollection(name);
  const index = list.findIndex((entry) => String(entry.id) === String(recordId));
  if (index >= 0) list.splice(index, 1);
}

export function addDemo(name, item) {
  const list = getDemoCollection(name);
  const nextId = list.reduce((max, entry) => Math.max(max, Number(entry.id) || 0), 0) + 1;
  const record = { id: nextId, createdAt: new Date().toISOString(), ...item };
  list.push(record);
  return { ...record };
}

export function getDemoRecord(name, recordId) {
  const data = getStore();
  const item = data[name]?.find((entry) => String(entry.id) === String(recordId));
  if (!item) return null;
  if (name === "users") {
    const shop = item.shopId ? data.shops.find((entry) => entry.id === item.shopId) : null;
    return {
      ...item,
      recentOrders: data.orders.filter((order) => order.userId === item.id).slice(0, 5)
        .map(({ id, orderReference, total, status, paymentStatus, createdAt }) => ({ id, orderReference, total, status, paymentStatus, createdAt })),
      shop: shop ? { id: shop.id, shopname: shop.shopname, username: shop.username, status: shop.status, verified: shop.verified } : null,
    };
  }
  if (name === "shops") {
    const owner = data.users.find((user) => user.id === item.userId);
    return {
      ...item,
      owner: owner ? { id: owner.id, username: owner.username, email: owner.email, enabled: owner.enabled, createdAt: owner.createdAt } : null,
      topProducts: data.products.filter((product) => product.shopId === item.id)
        .sort((left, right) => right.salesCount - left.salesCount).slice(0, 5)
        .map(({ id, name: productName, images, price, discountPrice, stockQuantity, status, salesCount }) => ({ id, name: productName, images, price, discountPrice, stockQuantity, status, salesCount })),
    };
  }
  if (name === "products") {
    return {
      ...item,
      recentReviews: data.reviews.filter((review) => review.productId === item.id).slice(0, 4)
        .map(({ id, username, rating, comment, hidden, reportsCount, createdAt }) => ({ id, username, rating, comment, hidden, reportsCount, createdAt })),
    };
  }
  if (name === "posts") return { ...item, comments: item.comments.map((comment) => ({ ...comment, replies: comment.replies.map((reply) => ({ ...reply })) })) };
  if (name === "orders") return { ...item, items: item.items.map((entry) => ({ ...entry })), history: item.history.map((entry) => ({ ...entry })) };
  return { ...item };
}

const RANGE_DAYS = { "7d": 7, "30d": 30, "90d": 90, "12m": 365 };
/* Revenue counts every order that wasn't cancelled or refunded. */
const isCounted = (order) => order.status !== "CANCELLED" && order.paymentStatus !== "REFUNDED";
const change = (current, previous) => previous ? round(((current - previous) / previous) * 100) : null;

/** Computes the GET /api/admin/dashboard response from the sample collections. */
export function getDemoDashboard(range = "30d") {
  const data = getStore();
  const days = RANGE_DAYS[range] || 30;
  const now = Date.now();
  const start = now - days * DAY;
  const previousStart = start - days * DAY;
  const inRange = (value, from, to) => {
    const time = Date.parse(value);
    return time >= from && time < to;
  };
  const current = data.orders.filter((order) => inRange(order.createdAt, start, now + 1));
  const previous = data.orders.filter((order) => inRange(order.createdAt, previousStart, start));
  const revenueOf = (orders) => round(orders.filter(isCounted).reduce((sum, order) => sum + order.total, 0));
  const revenue = revenueOf(current);
  const previousRevenue = revenueOf(previous);
  const newUsers = data.users.filter((user) => inRange(user.createdAt, start, now + 1)).length;
  const previousUsers = data.users.filter((user) => inRange(user.createdAt, previousStart, start)).length;
  const averageOf = (total, orders) => {
    const counted = orders.filter(isCounted).length;
    return counted ? round(total / counted) : 0;
  };
  const aov = averageOf(revenue, current);
  const previousAov = averageOf(previousRevenue, previous);

  const monthly = range === "12m";
  const buckets = [];
  if (monthly) {
    const today = new Date(now);
    for (let offset = 11; offset >= 0; offset -= 1) {
      const date = new Date(today.getFullYear(), today.getMonth() - offset, 1);
      buckets.push({ date: date.toISOString().slice(0, 10), from: date.getTime(), to: new Date(date.getFullYear(), date.getMonth() + 1, 1).getTime() });
    }
  } else {
    const today = new Date(now);
    const midnight = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const from = midnight - offset * DAY;
      buckets.push({ date: new Date(from).toISOString().slice(0, 10), from, to: from + DAY });
    }
  }
  const series = buckets.map(({ date, from, to }) => {
    const orders = data.orders.filter((order) => inRange(order.createdAt, from, to));
    return {
      date,
      revenue: revenueOf(orders),
      orders: orders.length,
      newUsers: data.users.filter((user) => inRange(user.createdAt, from, to)).length,
    };
  });

  const statusOrder = ["PENDING", "AWAITING_PAYMENT", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"];
  const ordersByStatus = statusOrder.map((status) => ({
    status,
    count: current.filter((order) => order.status === status).length,
  }));

  const categoryTotals = new Map();
  const shopTotals = new Map();
  const productById = new Map(data.products.map((product) => [product.id, product]));
  const categoryById = new Map(data.categories.map((category) => [category.id, category]));
  for (const order of current.filter(isCounted)) {
    for (const item of order.items) {
      const product = productById.get(item.productId);
      let category = categoryById.get(product?.categoryId);
      while (category?.parentId) category = categoryById.get(category.parentId);
      if (category) {
        const entry = categoryTotals.get(category.id) || { id: category.id, name: category.name, revenue: 0, orders: 0 };
        entry.revenue = round(entry.revenue + item.subtotal);
        entry.orders += 1;
        categoryTotals.set(category.id, entry);
      }
      const shopEntry = shopTotals.get(item.shopId) || { id: item.shopId, revenue: 0, orders: 0 };
      shopEntry.revenue = round(shopEntry.revenue + item.subtotal);
      shopEntry.orders += 1;
      shopTotals.set(item.shopId, shopEntry);
    }
  }

  return {
    range,
    summary: {
      revenue,
      revenueChange: change(revenue, previousRevenue),
      orders: current.length,
      ordersChange: change(current.length, previous.length),
      averageOrderValue: aov,
      averageOrderValueChange: change(aov, previousAov),
      newUsers,
      newUsersChange: change(newUsers, previousUsers),
      totalUsers: data.users.length,
      totalShops: data.shops.length,
      activeShops: data.shops.filter((shop) => shop.status === "APPROVED").length,
      totalProducts: data.products.length,
    },
    pending: {
      shopApplications: data.shops.filter((shop) => shop.status === "PENDING").length,
      openReports: data.reports.filter((report) => report.status === "OPEN").length,
      reportedPosts: data.posts.filter((post) => post.reportsCount > 0 && !post.hidden).length,
      reportedReviews: data.reviews.filter((review) => review.reportsCount > 0 && !review.hidden).length,
      lowStockProducts: data.products.filter((product) => product.stockQuantity <= data.settings.lowStockThreshold).length,
      ordersAwaitingConfirmation: data.orders.filter((order) => order.status === "PENDING").length,
    },
    series,
    ordersByStatus,
    topCategories: [...categoryTotals.values()].sort((left, right) => right.revenue - left.revenue).slice(0, 6),
    topShops: [...shopTotals.values()]
      .sort((left, right) => right.revenue - left.revenue)
      .slice(0, 5)
      .map((entry) => {
        const shop = data.shops.find((item) => item.id === entry.id);
        return { ...entry, shopname: shop?.shopname, username: shop?.username, logoUrl: shop?.logoUrl || null, verified: shop?.verified, followersCount: shop?.followersCount };
      }),
    recentOrders: data.orders.slice(0, 6).map(({ id, orderReference, fullName, username, total, status, paymentMethod, paymentStatus, createdAt, items }) => (
      { id, orderReference, fullName, username, total, status, paymentMethod, paymentStatus, createdAt, itemsCount: items.length }
    )),
    recentUsers: [...data.users].sort((left, right) => right.createdAt.localeCompare(left.createdAt)).slice(0, 6)
      .map(({ id, username, email, role, enabled, createdAt }) => ({ id, username, email, role, enabled, createdAt })),
  };
}

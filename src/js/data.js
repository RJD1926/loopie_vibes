window.Loopie = window.Loopie || {};

window.Loopie.PRODUCTS = [
  {
    id: 1,
    name: "Sunflower Keychain",
    price: 129,
    category: "Keychains",
    description: "Bright handmade yellow sunflower crochet keychain with green leaves and hanging loop.",
    rating: 5.0,
    reviewsCount: 41,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-sunflower-keychain.jpg",
    badgeColor: "bg-[#B96C78]",
    tag: "Handmade"
  },
  {
    id: 2,
    name: "Morpankh Keychain",
    price: 149,
    category: "Keychains",
    description: "Vibrant emerald, teal, and gold morpankh (peacock feather) crochet keyring.",
    rating: 4.9,
    reviewsCount: 36,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-peacock-keychain.jpg",
    badgeColor: "bg-[#2D8A8A]",
    tag: "Unique"
  },
  {
    id: 11,
    name: "Crochet Bike Keychain",
    price: 300,
    category: "Keychains",
    description: "Handcrafted black & slate-blue crochet motorcycle keychain with sturdy metal keyring.",
    rating: 5.0,
    reviewsCount: 19,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-bike-keychain-1.jpg",
    images: [
      "./src/assets/images/client-bike-keychain-1.jpg",
      "./src/assets/images/client-bike-keychain-2.jpg",
      "./src/assets/images/client-bike-keychain-3.jpg"
    ],
    badgeColor: "bg-[#2B2523]",
    tag: "3 Views"
  },
  {
    id: 12,
    name: "Letter Keychain",
    price: 100,
    category: "Keychains",
    description: "Personalized teal & white crochet initial letter keychain with mini flower charm.",
    rating: 5.0,
    reviewsCount: 31,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-initial-keychain-1.jpg",
    images: [
      "./src/assets/images/client-initial-keychain-1.jpg",
      "./src/assets/images/client-initial-keychain-2.jpg"
    ],
    badgeColor: "bg-[#2D8A8A]",
    tag: "Custom Letter"
  },
  {
    id: 13,
    name: "Cute Penguin (Single)",
    price: 199,
    category: "Keychains",
    description: "Adorable handmade single amigurumi penguin plushie keychain.",
    rating: 5.0,
    reviewsCount: 28,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-penguin-keychain.jpg",
    badgeColor: "bg-[#B96C78]",
    tag: "Single"
  },
  {
    id: 16,
    name: "Cute Penguin (Double Set)",
    price: 379,
    category: "Keychains",
    description: "Pair of adorable handmade blue & pink amigurumi penguin keychains (set of 2).",
    rating: 5.0,
    reviewsCount: 24,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-penguin-keychain.jpg",
    badgeColor: "bg-[#8D6CB9]",
    tag: "Double Set"
  },
  {
    id: 14,
    name: "Happy Flower Charm",
    price: 149,
    category: "Keychains",
    description: "Cheerful pink & magenta ruffled crochet flower charm with cute embroidered smile.",
    rating: 4.9,
    reviewsCount: 22,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-smiley-flower-1.jpg",
    images: [
      "./src/assets/images/client-smiley-flower-1.jpg",
      "./src/assets/images/client-smiley-flower-2.jpg"
    ],
    badgeColor: "bg-[#B96C78]",
    tag: "2 Views"
  },
  {
    id: 17,
    name: "Moon & Star Keychain",
    price: 199,
    category: "Keychains",
    description: "Adorable handmade smiling cream moon & sky-blue star crochet keychain duo.",
    rating: 5.0,
    reviewsCount: 18,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-moon-star-keychain-1.jpg",
    images: [
      "./src/assets/images/client-moon-star-keychain-1.jpg",
      "./src/assets/images/client-moon-star-keychain-2.jpg",
      "./src/assets/images/client-moon-star-keychain-3.jpg"
    ],
    badgeColor: "bg-[#2D8A8A]",
    tag: "3 Views"
  },
  {
    id: 3,
    name: "Bow Hairclip",
    price: 129,
    category: "Hair Clips",
    description: "Soft pastel pink hand-stitched crochet bow hairclip for effortless everyday charm.",
    rating: 5.0,
    reviewsCount: 48,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-pink-bow-clip.jpg",
    badgeColor: "bg-[#B96C78]",
    tag: "Best Seller"
  },
  {
    id: 4,
    name: "Strawberry Hairclip",
    price: 100,
    category: "Hair Clips",
    description: "Adorable pair of bright pink & green crochet strawberry hairclips (set of 2).",
    rating: 4.9,
    reviewsCount: 33,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-strawberry-clips.jpg",
    badgeColor: "bg-[#2B2523]",
    tag: "Set of 2"
  },
  {
    id: 5,
    name: "Flower Embroidery Hairclip",
    price: 149,
    category: "Hair Clips",
    description: "Warm beige oval crochet snap clip with delicate yellow floral hand embroidery.",
    rating: 4.9,
    reviewsCount: 27,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-floral-clip.jpg",
    badgeColor: "bg-[#8D6CB9]",
    tag: "Hand Stitched"
  },
  {
    id: 6,
    name: "Mini Hair Clip",
    price: 69,
    category: "Hair Clips",
    description: "Cute pair of lavender-purple crochet mini bow snap clips (set of 2).",
    rating: 4.8,
    reviewsCount: 24,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-purple-clips.jpg",
    badgeColor: "bg-[#8D6CB9]",
    tag: "Mini Pair"
  },
  {
    id: 15,
    name: "Crochet Bow Hair Clip",
    price: 169,
    category: "Hair Clips",
    description: "Classic crisp white crochet hair bow with contrasting black scalloped border.",
    rating: 4.9,
    reviewsCount: 25,
    isBestSeller: true,
    isFeatured: true,
    image: "./src/assets/images/client-white-bow-clip.jpg",
    badgeColor: "bg-[#2B2523]",
    tag: "Hair Clip"
  }
];

window.Loopie.HERO_GALLERY = [
  {
    title: "Sunflower Keychain",
    subtitle: "Handmade Charm",
    hoverLabel: "Sunflower Keychain",
    image: "./src/assets/images/client-sunflower-keychain.jpg",
    elevated: false
  },
  {
    title: "Cute Penguin Keychains",
    subtitle: "Amigurumi Craft",
    hoverLabel: "Penguin Plushies",
    badge: "Loved",
    image: "./src/assets/images/client-penguin-keychain.jpg",
    elevated: true
  },
  {
    title: "Bow Hairclip",
    subtitle: "Hair Accessory",
    hoverLabel: "Crochet Bow Clip",
    image: "./src/assets/images/client-pink-bow-clip.jpg",
    elevated: false
  }
];

window.Loopie.CATEGORIES = [
  {
    id: "keychains",
    filterKey: "Keychains",
    name: "Crochet Keychains",
    count: 8,
    image: "./src/assets/images/client-sunflower-keychain.jpg"
  },
  {
    id: "hair-clips",
    filterKey: "Hair Clips",
    name: "Hair Accessories",
    count: 5,
    image: "./src/assets/images/client-pink-bow-clip.jpg"
  },
  {
    id: "plushies",
    filterKey: "Keychains",
    name: "Penguin Keychains",
    count: 2,
    image: "./src/assets/images/client-penguin-keychain.jpg"
  },
  {
    id: "initials",
    filterKey: "Keychains",
    name: "Letter Keychains",
    count: 1,
    image: "./src/assets/images/client-initial-keychain-1.jpg"
  }
];

window.Loopie.TESTIMONIALS = [];

window.Loopie.INSTAGRAM_GALLERY = [
  "./src/assets/images/client-pink-bow-clip.jpg",
  "./src/assets/images/client-strawberry-clips.jpg",
  "./src/assets/images/client-floral-clip.jpg",
  "./src/assets/images/client-purple-clips.jpg"
];

window.Loopie.escapeHtml = function (str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};
